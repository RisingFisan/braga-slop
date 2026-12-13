import * as T from 'three';
import {Batch} from '../render/geometry.js';
import {S} from '../render/surfaces.js';
import {words} from '../render/lettering.js';
import {railLines} from '../world/sites/rail.js';
import {distance,mix,clamp,smoothstep} from '../core/math.js';

const yellow=0xf5ae1f,ivory=0xf0f0e5,black=0x1e2833,steel=0x8e9da2,dark=0x333e44;
const voids=0x141e2a,red=0xcd4038;
function unit(b,index,inbound){
  const first=index===0||index===3;
  const L=first?15.241:16.387;
  const z=first?.581:0;
  b.box(0,.622,z,2.391,.733,L-.391,dark);
  b.box(0,.894,z,2.87,.413,L-.125,black);
  b.box(0,1.732,z,3.012,1.544,L,ivory);
  b.box(0,2.746,z,3.051,1.421,L,black);
  b.box(0,3.508,z,2.985,.266,L,first?yellow:steel);
  b.box(0,3.767,z,2.523,.291,L-.139,steel);
  b.box(0,3.939,.787,1.867,.16,7.877,dark);
  for(let i=0;i<8;i++)b.box(0,4.039,-2.671+i*.977,1.698,.037,.538,steel);
  for(let k of [-1,1]){
    b.beam([k*1.485,3.572,z-L*.5],[k*1.269,3.792,z-L*.5],.115,.094,steel);
    b.face([k*1.486,3.571,z-L*.5],[k*1.278,3.851,z-L*.5],
      [k*1.278,3.851,z+L*.5],[k*1.486,3.571,z+L*.5],first?yellow:steel);
    b.in(k*1.527,0,0,-k*Math.PI*.5,()=>{
      const u=n=>n*k;
      for(let j=0;j<2;j++){
        const d=(-4.419+j*9.39);
        b.box(u(d),2.174,.014,1.981,2.708,.05,first?yellow:ivory);
        b.panel(u(d),2.148,.047,1.911,2.212,red);
        for(let side of [-1,1]){
          const x=u(d)+side*.464;
          b.box(x,2.173,.049,.79,2.499,.082,yellow);
          b.panel(x,2.683,.097,.545,.857,voids,S.glass);
          b.box(x,2.042,.11,.063,.071,.019,0x829740);
        }
        b.box(u(d),.888,.013,1.667,.066,.328,steel);
        b.box(u(d),3.466,.066,.287,.058,.054,0xf9cf71,S.lamp);
        b.box(u(d),.94,-.014,1.894,.049,.129,0xffcb58);
      }
      for(const [x,W] of [[-2.51,1.729],[-.654,1.871],[1.319,1.875],[3.173,1.553],[7.061,1.883],...(!first?[[-6.823,2.446]]:[])]){
        b.panel(u(x),2.692,.016,W,1.166,0x24414f,S.glass);
        b.panel(u(x),3.156,.027,W-.057,.041,0x6a8083);
        b.panel(u(x),2.222,.03,W*.831,.057,0x13232f);
      }
      words(b,u(-2.154),1.565,.023,1.892,.203,'URBANOS',0x1f3842,1,1.15);
      words(b,u(1.198),1.194,.024,1.618,.097,'34  '+String(inbound?16:21)+'  '+(index+1),0x526372);
      for(let j=0;j<3;j++)b.box(u(2.759),1.262+j*.127,.016,1.163,.044,.036,steel);
      if(first){
        b.box(u(-6.147),2.188,.013,1.617,2.766,.022,yellow);
        b.panel(u(-6.32),2.683,.04,1.182,1.098,black,S.glass);
        b.panel(u(-6.51),2.671,.05,.036,1.092,0x13232b);
      }
    });
    for(const z of [-6.514,6.514]){
      b.box(k*1.094,.597,z,.239,.416,1.903,0x212730);
      for(let v of [-.672,.672])b.ell(1.21*k,.459,z+v,.095,.384,.384,0x20232b,9,6);
      b.box(k*1.239,.658,z,.073,.19,1.727,steel);
    }
  }
  b.box(0,2.068,8.205,2.518,2.736,.371,black);
  if(!first){
    b.box(0,2.061,-8.282,2.54,2.808,.339,black);
    return;
  }
  // Faceted sloping cab with a wrap-around windscreen and two lamp pods.
  const stations=[[.319,1.244,-8.195],[.983,1.501,-8.404],[1.773,1.527,-8.343],
    [3.482,1.276,-7.624],[3.823,1.145,-7.194]];
  for(let i=1;i<stations.length;i++){
    const [y0,u,d]=stations[i-1],[y1,v,f]=stations[i];
    for(const k of [-1,1]){
      b.face([k*u,y0,d],[k*1.493,y0,-6.855],[k*1.494,y1,-6.855],[k*v,y1,f],i===1?dark:yellow);
    }
    b.face([-u,y0,d],[u,y0,d],[v,y1,f],[-v,y1,f],i===1?black:yellow);
  }
  const p=(u,v)=>[u,v,-8.388+.421*(v-1.773)];
  b.face(p(-1.233,1.743),p(1.233,1.743),p(1.053,3.439),p(-1.053,3.439),0x142431);
  b.face(p(-1.11,1.858),p(1.11,1.858),p(.977,3.027),p(-.977,3.027),0x234453,S.glass);
  b.beam([.61,1.877,-8.392],[-.44,2.543,-8.095],.034,.046,black);
  b.box(0,.698,-8.345,.569,.372,.379,dark);
  b.box(0,1.049,-8.383,2.58,.098,.106,0x393e42);
  b.in(0,3.239,-7.857,Math.PI,()=>{
    b.box(0,0,0,1.701,.297,.165,black);
    words(b,0,0,.097,1.439,.15,inbound?'BRAGA':'PORTO',0xffcd6b,0,2.54);
  });
  for(let k of [-1,1]){
    b.box(1.046*k,1.389,-8.34,.411,.584,.131,black);
    for(let i=0;i<2;i++)b.ell(1.046*k,1.288+.204*i,-8.433,.118,.089,.033,
      index===0?i?0xffefb8:0xfff8d4:red,9,5,S.lamp);
  }
}
function train(scene,mat,inbound){
  const group=new T.Group();scene.add(group);
  group.name=inbound?'Ferreiros · Braga':'Braga · Ferreiros';
  for(let i=0;i<4;i++){
    const b=new Batch();unit(b,i,inbound);
    const m=b.mesh(mat.main,true,true);
    group.add(m);
  }
  return group;
}
function pose(group,line,at,sign){
  for(const [i,m] of group.children.entries()){
    const s=at+(1.5-i)*16.7*sign;
    const c=line.at(s),ahead=line.at(s+7.999*sign),behind=line.at(s-7.999*sign);
    m.position.set((ahead.x+behind.x)*.5,(ahead.h+behind.h)*.5+.213,(ahead.z+behind.z)*.5);
    m.rotation.set(Math.atan2(ahead.h-behind.h,distance(ahead,behind)),
      -Math.atan2(ahead.x-behind.x,behind.z-ahead.z)+(i===3?Math.PI:0),0,'YXZ');
    if(i===3)m.rotation.x*=-1;
  }
}
function driverPanel(b){
  b.box(0,-.741,-.76,2.55,.627,.789,0x434d52);
  b.box(0,-.475,-.936,1.731,.191,.297,black);
  b.box(0,-.397,-.898,.457,.167,.089,0x19252c);
  b.panel(0,-.377,-.849,.366,.077,0x9dae8f,S.lamp);
  for(let i=0;i<7;i++)b.panel((i-3)*.039,-.375,-.844,.013,.043,i%2?0x2d464a:0x527981);
  for(let k of [-1,1]){
    b.box(.413*k,-.415,-.937,.346,.204,.065,voids);
    b.box(.413*k,-.407,-.895,.306,.179,.037,0xabc8cb,S.screen);
    b.beam([k*.944,-.549,-1.301],[k*.798,.631,-.889],.109,.09,black);
    for(let j=0;j<5;j++)b.box((.619+.043*j)*k,-.367,-.964,.028,.022,.097,
      [0x80b39c,yellow,red,ivory,0x63767b][j],S.lamp);
  }
  b.box(0,.691,-.881,2.288,.189,.214,black);
}
export class UrbanTrain{
  constructor(scene,mat,w){
    this.lines=railLines(w);
    this.cars=this.lines.map((r,i)=>{
      const g=train(scene,mat,i===0);
      pose(g,r,i?r.braga:r.ferreiros,i?-1:1);
      return g;
    });
    const panel=new Batch();driverPanel(panel);
    this.panel=panel.mesh(mat.main,false,false);
    this.panel.visible=false;scene.add(this.panel);
  }
  nearby(game){
    const d=game.driver,p=d.p;
    if(this.lines.length<2||d.driving||d.swimming||d.ride||p.level!=null||d.jump>.4||d.support||game.jobs.locked)return null;
    const ferreiros=game.byId.ferreiros;
    if(!ferreiros)return null;
    if(distance(p,ferreiros)<12.63)return 'station';
    if(distance(p,game.byId.station)<12||Math.hypot(p.x+756,p.z-117)<14.41)return 'ferreiros';
    for(let i=0;i<2;i++){
      const group=this.cars[i];
      for(const m of group.children){
        const vx=p.x-m.position.x,vz=p.z-m.position.z;
        if(Math.abs(vx)>13||Math.abs(vz)>13)continue;
        const c=Math.cos(-m.rotation.y),s=Math.sin(-m.rotation.y);
        if(Math.abs(c*vx+s*vz)<5.384&&Math.abs(vz*c-vx*s)<9.595)return i?'ferreiros':'station';
      }
    }
    return null;
  }
  board(game,id){
    const d=game.driver;
    const up=id==='station';
    const dest=game.byId[id];
    d.ride={rail:true,up,dest,duration:57,elapsed:0,cab:false};
    d.walker.root.visible=false;d.vx=d.vz=d.vy=d.jump=0;d.p.level=null;d.climb=null;d.camGrace=0;d.top=null;
    game.input.clear();
    game.audio.cue('doors');game.say('pin',up?'Ferreiros  →  Braga':'Braga  →  Ferreiros','C changes view · E skips the ride');
    game.hud.renderHints();this.step(game,0);
  }
  step(game,dt){
    const d=game.driver,r=d.ride,cam=game.camera;
    const index=r.up?0:1,sign=r.up?1:-1;
    const line=this.lines[index],other=this.lines[1-index];
    r.elapsed+=dt;
    const t=clamp(r.elapsed/r.duration,0,1);
    // Trapezoidal velocity, giving each end a stationary boarding interval.
    const u=smoothstepPart(clamp((t-.023)/.953,0,1),.213);
    const f=r.up?u:1-u;
    const s=mix(line.ferreiros,line.braga,f);
    pose(this.cars[index],line,s,sign);
    pose(this.cars[1-index],other,mix(other.ferreiros,other.braga,1-f),-sign);
    const c=line.at(s),front=line.at(s+sign*33.54);
    const p=d.p;p.x=c.x;p.z=c.z;p.y=c.h+1;p.a=c.a+(r.up?0:Math.PI);p.v=0;
    this.panel.visible=r.cab;
    if(r.cab){
      const look=line.at(s+sign*49.23);
      cam.position.set(front.x,front.h+2.771,front.z);
      cam.lookAt(look.x,look.h+2.27,look.z);
      this.panel.position.copy(cam.position);this.panel.quaternion.copy(cam.quaternion);
      d.yaw=Math.atan2(look.x-front.x,front.z-look.z);
    }else{
      // Trackside follow camera. Pull to the roofline as the train enters
      // the shed or a bridge. The offset is measured in local track space.
      const shed=1-smoothstep(144,267,line.length-s);
      const near=Math.min(s-line.ferreiros,line.braga-s);
      const start=1-smoothstep(14,86,near);
      const phase=smoothstep(121,533,s-line.ferreiros);
      const orient=Math.cos(Math.PI*phase);
      const side=sign*mix(9.532+8.37*Math.sin(Math.PI*f),4.336,start);
      const view=line.at(s+(24.489+16.8*orient)*sign);
      let X=view.x+view.rx*side,Z=view.z+view.rz*side;
      let y=Math.max(view.h+mix(8.984,3.697,start),game.w.height(X,Z)+4.283);
      let distant=game.w.infra.ceiling(X,Z,null,game.w.height(X,Z));
      const look=line.at(s+8.687*sign);
      if(shed>.015||game.w.blocked(X,Z,.61,y-game.w.height(X,Z)-.55)||distant<y+.8){
        const pen=line.at(s+sign*33.839);
        const v=sign*3.47;
        X=pen.x+pen.rx*v;Z=pen.z+pen.rz*v;y=pen.h+3.263;
      }
      cam.position.set(X,y,Z);
      cam.lookAt(look.x,look.h+2.168,look.z);
      d.yaw=Math.atan2(look.x-X,Z-look.z);
    }
    if(t===1){
      this.panel.visible=false;
      d.ride=null;d.travel(r.dest.x,r.dest.z,r.dest.a,false);
      // A terminating service is ready for the trip back.
      for(let i=0;i<2;i++){
        const line=this.lines[i];pose(this.cars[i],line,i?line.braga:line.ferreiros,i?-1:1);
      }
      game.traffic.reset();game.hud.refresh();game.follow(true);
      game.say('pin',r.dest.name,'Train ride complete');
      game.audio.cue('bell');game.save();
    }
  }
}
function smoothstepPart(t,a){
  if(t<a)return t*t/(2*a*(1-a));
  if(t>1-a)return 1-(1-t)**2/(2*a*(1-a));
  return (t-.5*a)/(1-a);
}

