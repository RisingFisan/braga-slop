import * as T from 'three';
import {Walker} from '../../game/actors.js';
import {Batch,disposeObject} from '../../render/geometry.js';
import {angDif,choose,damp,hash,heading,rng,smoothstep} from '../../core/math.js';
import {S} from '../../render/surfaces.js';
import {words} from '../../render/lettering.js';
import {Fittings,ivory} from '../interiorObjects.js';
import {HotelPlan,X,Z,F,A} from './hotelLayout.js';
import {floor,reception} from './hotelShell.js';
import {roomParts,bedroom} from './hotelRooms.js';
import {view} from './hotelViews.js';
export {HotelPlan} from './hotelLayout.js';

const PI=Math.PI,Q=PI/2;

function staff(h,material){
  const q=h.style,r=rng(q.seed);
  const concierge=new Walker(material,true,q.seed,{
    frame:choose(r,[0,1]),skin:choose(r,[0,1,2,3,4,5]),hair:choose(r,[0,1,2,3,4,6]),
    cut:choose(r,[0,1,2,4,5]),eyes:r()>.71?2:1,beard:0,shirt:6,jacket:3,pants:6,shoe:1,bag:1
  });
  const coat=new Batch();
  coat.poly([[-.126,.467],[.126,.467],[.081,.317],[0,.188],[-.081,.317]],-.139,.011,ivory);
  coat.poly([[-.042,.449],[.042,.449],[.021,.405],[.033,.276],[0,.22],[-.031,.276],[-.02,.405]],-.151,.009,q.base);
  for(const s of [-1,1]){
    coat.poly([[.112*s,.459],[.172*s,.384],[.119*s,.329],[.137*s,.301],[.005*s,.096],[.093*s,.336]],-.149,.014,0x353640);
    coat.box(s*.085,.129,-.147,.098,.013,.012,q.metal);
  }
  coat.box(-.092,.242,-.161,.114,.057,.012,q.metal);
  coat.box(-.09,.244,-.171,.082,.022,.006,ivory);
  for(let i=0;i<3;i++)coat.box(0,.026-i*.069,-.143,.013,.013,.013,q.metal);
  concierge.chest.add(coat.mesh(material,false,false));
  for(const {arm,elbow} of concierge.arms){
    const upper=new Batch(),cuff=new Batch(),suit=0x292d37;
    upper.ell(0,.001,0,.095,.094,.102,suit,11,6);
    upper.cyl(0,-.183,0,.093,.079,.253,suit,11,0,0,1.089);
    cuff.ell(0,.01,0,.078,.079,.079,suit,9,5);
    cuff.cyl(0,-.107,0,.078,.067,.25,suit,10,0,0,1.09);
    cuff.cyl(0,-.234,0,.066,.059,.042,ivory,11,0,0,1.086);
    arm.add(upper.mesh(material,false,false));
    elbow.add(cuff.mesh(material,false,false));
  }
  const person={actor:concierge,x:-.223,z:2.398,a:PI,attention:0};
  concierge.place(person.x,0,person.z,person.a);
  h.people.push(person);
  h.root.add(concierge.root);
  const guest=new Walker(material,false,hash(q.seed,91));
  guest.place(-7.896,0,6.042,Q);
  guest.shadow.visible=false;
  const book=new Batch();
  for(const s of [-1,1])book.in(.088*s,.154,-.441,s*.419,()=>{
    book.box(0,0,0,.191,.242,.016,s>0?q.base:0x9b5438);
    book.in(0,0,-.013,PI,()=>{
      words(book,0,.064,0,.146,.024,'BRAGA',ivory,1);
      book.panel(0,-.026,0,.134,.119,q.accent);
      book.panel(0,-.023,.002,.112,.097,0xffffff,S.blue,.349,.32);
    });
    book.box(0,.003,.012,.169,.217,.013,ivory);
    for(let i=0;i<6;i++)book.box(0,.063-.02*i,.019,.124,.004,.002,0x7d7a72);
  });
  guest.chest.add(book.mesh(material,false,false));
  h.people.push({actor:guest,guest:true});
  h.root.add(guest.root);
}

function animate(p,dt,player){
  const a=p.actor;
  a.pose(dt,0);
  const t=a.time;
  if(p.guest){
    a.pelvis.position.y=.494/a.root.scale.x+.093;
    for(const {thigh,shin,foot} of a.legs){
      thigh.rotation.x=1.538;
      shin.rotation.x=-1.569;
      foot.rotation.x=0;
    }
    a.head.rotation.x=-.267+.044*Math.cos(1.376*t);
    a.chest.rotation.x=-.105;
    for(const {arm,elbow,s} of a.arms){
      arm.rotation.x=.314;
      arm.rotation.z=-s*.119;
      elbow.rotation.x=1.271+.052*Math.sin(1.375*t);
    }
    return;
  }
  const x=player.x-p.x,z=player.z-p.z,angle=angDif(p.a,heading(x,z));
  const engaged=Math.abs(angle)<1.399?1-smoothstep(2.237,6.06,Math.hypot(x,z)):0;
  p.attention=damp(p.attention,engaged,5.044,dt);
  const look=p.attention;
  a.head.rotation.y=angle*(-.643*look)+.238*(1-look);
  a.head.rotation.x=.048*Math.cos(t*2.613)-.181*(1-look);
  a.chest.rotation.y-=angle*look*.224;
  a.chest.rotation.x=-.138*(1-look);
  for(const {arm,elbow,s} of a.arms){
    const wave=s===1?look*smoothstep(.15,.927,Math.sin(t*1.336)):0;
    arm.rotation.x=.422+.137*Math.sin(2.401*t)*s*(1-look)+wave*.117;
    arm.rotation.z=s*(.096+.423*wave);
    elbow.rotation.x=1.192+.211*s*Math.cos(2.331*t)+.931*wave;
    elbow.rotation.z=s*wave*.233*Math.sin(7.37*t);
  }
}

export class Hotel extends HotelPlan{
  constructor(materials,s){
    super(s);
    this.materials=materials;
    this.daylight=materials.uniforms?.daylight?.value??1;
    this.scene=new T.Scene();
    this.scene.background=new T.Color(0x99d1f6);
    this.scene.fog=new T.FogExp2(0xf5ebd7,.01461);
    const q=this.style,H=this.height,mat=materials.main;
    this.root=new T.Group();
    this.root.name='Hotel · '+q.name;
    this.scene.add(this.root);
    this.root.add(floor(this));
    this.people=[];
    const b=new Fittings();
    reception(this,b,mat);
    roomParts(this,b,null);
    b.finish(this.root,mat);
    for(const room of this.rooms){
      const g=new Fittings(),group=room.group=new T.Group();
      group.name=room.name;
      bedroom(this,g,room);
      g.finish(group,mat);
      this.root.add(group);
    }
    const sky=this.outdoor=mat.clone();
    sky.onBeforeCompile=mat.onBeforeCompile;
    sky.customProgramCacheKey=mat.customProgramCacheKey;
    // The full-size street beyond each wall is only visible through its
    // windows. Exclude both sides while looking down a closed corridor.
    this.frustum=new T.Frustum();this.project=new T.Matrix4();
    this.windows=[true,false].map(rear=>{
      const b=new Fittings(),group=new T.Group(),z=rear?-Z:Z;
      view(b,this,rear);
      b.finish(group,sky);
      this.root.add(group);
      const bounds=new T.Box3(new T.Vector3(-X,0,z-.23),new T.Vector3(X,2.978,z+.23));
      return {rear,group,bounds,inView:true};
    });
    if(typeof document!=='undefined')staff(this,mat);

    const hemi=new T.HemisphereLight(0xffefda,0xe1d6d3,1.462);
    const sun=this.sun=new T.DirectionalLight(0xffecd4,1.377);
    sun.position.set(1.824,5.625,4.112);
    const fill=new T.DirectionalLight(0xc8e6ff,.641);
    fill.position.set(-2.866,3.06,-4.331);
    const desk=new T.PointLight(0xffdaa1,5.721,7.329,1.714);
    desk.position.set(.103,Math.min(3.018,H-.228),4.189);
    const warm=this.warm=new T.PointLight(0xffdaa0,4.156,8.981,1.789);
    warm.position.set(0,2.411,6.761);
    this.root.add(hemi,sun,fill,desk,warm);
    this.update(0,this.spawn);
  }
  camera(camera,...args){
    const show=super.camera(camera,...args);
    camera.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(this.project.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const w of this.windows)w.inView=this.frustum.intersectsBox(w.bounds);
    return show;
  }
  update(dt,p=this.spawn){
    this.doorsAt(p,dt);
    for(const person of this.people)animate(person,dt,p);
    const day=this.materials.uniforms?.daylight?.value??1;
    if(this.sunDay!==day){
      this.sunDay=day;
      this.sun.intensity=.326+1.174*day;
      this.outdoor.color.setRGB(.083+.917*day,.148+.852*day,.269+.731*day);
      this.scene.background.setHex(0x99d1f6).multiplyScalar(.064+day*.98);
      this.scene.fog.color.setHex(0xf7edd9).multiplyScalar(.344+.681*day);
    }
    let x=0,z=5.918;
    if(p.z<A){x=p.x;z=-.161}
    for(const r of this.rooms){
      const inside=p.z<F&&p.x>=r.left&&p.x<=r.right;
      r.group.visible=inside||r.door.open>.001;
      if(inside){
        x=(p.x+r.x)*.5;
        z=(p.z+r.z)*.5;
      }
    }
    const open=this.doors.some(d=>d.open>.001);
    for(const w of this.windows)w.group.visible=w.inView&&(open||(w.rear?p.z<F:p.z>=F));
    const target=this.warm.position;
    target.set(dt?damp(target.x,x,5.61,dt):x,2.646,dt?damp(target.z,z,5.61,dt):z);
  }
  dispose(){
    for(const p of this.people)p.actor.shadow.material.dispose();
    this.people.length=0;
    this.outdoor.dispose();
    disposeObject(this.root);
  }
}
