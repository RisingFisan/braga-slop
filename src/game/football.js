import * as T from 'three';
import {Walker,shadowBlob} from './actors.js';
import {penaltyField,fieldXY} from '../world/sites/pitches.js';
import {Batch} from '../render/geometry.js';
import {clamp,smoothstep,distance,mix} from '../core/math.js';

const R=.112, LINE=-52.5, SPOT=-41.5, HALF=3.66, HEIGHT=2.44;

// Truncate an icosahedron to form twenty hexagons and twelve pentagons.
// The slight insets between panels suggest the stitched seams.
function football(material){
  const b=new Batch(),geom=new T.IcosahedronGeometry(1,0),positions=geom.attributes.position;
  const vertices=new Map(),normal=new T.Vector3(),other=new T.Vector3();
  const cut=(a,b)=>a.clone().multiplyScalar(2).add(b).normalize();
  const panel=(v,c)=>{
    const centre=v.reduce((s,p)=>s.add(p),new T.Vector3()).normalize();
    const corners=v.map(p=>p.clone().lerp(centre,.043).normalize().multiplyScalar(R*.967).toArray());
    const mid=centre.multiplyScalar(R).toArray();
    corners.forEach((p,i)=>b.tri(mid,p,corners[(i+1)%v.length],c));
  };
  b.ell(0,0,0,.107,.107,.107,0x444953,18,11);
  for(let i=0;i<positions.count;i+=3){
    const tri=[i,i+1,i+2].map(n=>new T.Vector3().fromBufferAttribute(positions,n));
    const hex=[];
    for(let j=0;j<3;j++){
      const p=tri[j],q=tri[(j+1)%3],u=cut(p,q);
      hex.push(u,cut(q,p));
      const key=p.toArray().join(',');
      if(!vertices.has(key))vertices.set(key,{p,ring:[]});
      vertices.get(key).ring.push(u);
    }
    panel(hex,0xfffcf4);
  }
  for(const {p,ring} of vertices.values()){
    normal.crossVectors(p,ring[0]).normalize();other.crossVectors(p,normal);
    const angle=v=>Math.atan2(v.dot(normal),v.dot(other));
    panel(ring.sort((a,b)=>angle(a)-angle(b)),0x172236);
  }
  geom.dispose();
  const ball=b.mesh(material);ball.castShadow=true;
  return ball;
}

// Local field coordinates keep physics independent of the two stadium bearings.
export class PenaltyShot{
  constructor(x,keeper){
    this.x=0;this.y=R;this.z=SPOT;
    this.vz=-20.8;this.vx=x*-this.vz/11;this.vy=5.01;
    this.result='';this.time=0;this.keeper=keeper;
  }
  update(dt){
    const count=Math.ceil(dt*160);
    for(let i=0;i<count;i++)this.step(dt/count);
  }
  step(dt){
    this.time+=dt;
    const before=this.z;
    this.vy-=9.81*dt;
    this.x+=this.vx*dt;this.y+=this.vy*dt;this.z+=this.vz*dt;
    if(this.y<R){
      this.y=R;this.vy=Math.abs(this.vy)>.6?-this.vy*.5:0;
      const drag=Math.exp(-1.5*dt);
      this.vx*=drag;this.vz*=drag;
    }
    if(!this.result){
      if(this.z<=LINE+.84&&before>LINE+.84){
        const {x,reach}=this.keeper;
        if(Math.abs(this.x-x)<reach+R&&this.y<2.1){
          this.result='Saved';this.vz=6.2;this.vx=(this.x-x)*5.3;this.vy=2.31;
        }
      }
      if(this.z<=LINE+R&&before>LINE+R){
        if(Math.abs(Math.abs(this.x)-HALF)<R+.06&&this.y<HEIGHT+R){
          this.vz=9.4;this.vx*=1.24;this.vy=2;this.result='Off the post';
        }else if(Math.abs(this.y-HEIGHT)<R+.06&&Math.abs(this.x)<HALF){
          this.vz=6;this.vy=-4;this.result='Crossbar';
        }
      }
      if(this.z<LINE-R){
        this.result=Math.abs(this.x)<HALF-R&&this.y<HEIGHT-R?'Goal!':'Wide';
      }
    }
    if(this.result==='Goal!'){
      if(this.z<LINE-1.91){
        this.z=LINE-1.91;this.vz=Math.abs(this.vz)*.11;this.vx*=.25;this.vy=-.3;
      }
      if(Math.abs(this.x)>HALF-R&&this.z<LINE){
        this.x=Math.sign(this.x)*(HALF-R);this.vx*=-.23;
      }
    }
  }
}

export class Football{
  constructor(g){
    this.g=g;
    this.group=new T.Group();g.scene.add(this.group);
    this.group.visible=false;
    this.ball=football(g.mat.main);this.shadow=shadowBlob(.45,.44,.74);
    this.keeper=new Walker(g.mat.main,false,127);
    this.keeper.root.scale.setScalar(1.054);
    this.reticle=new T.Mesh(new T.RingGeometry(.22,.282,36),new T.MeshBasicMaterial({
      color:0xffcb43,depthTest:false,depthWrite:false,transparent:true,side:T.DoubleSide,
    }));
    this.reticle.renderOrder=10;
    const dot=new T.Mesh(new T.CircleGeometry(.046,12),new T.MeshBasicMaterial({color:0xffffff,depthTest:false,depthWrite:false,transparent:true}));
    this.reticle.add(dot);dot.renderOrder=11;
    this.group.add(this.ball,this.keeper.root,this.reticle,this.shadow);
    this.active=false;
  }
  setup(){
    let {jobs,driver:d}=this.g,p=jobs.step?.point;
    if(!p||jobs.pin||jobs.step.kind!=='kick'||d.driving)return;
    const pitch=this.pitch=penaltyField[p.id];
    this.group.position.set(pitch.x,this.g.w.floor(p.x,p.z)+.018,pitch.z);
    this.group.rotation.y=-pitch.a;
    this.active=true;this.prevMode=d.mode;
    this.aim=0;this.elapsed=-1;this.shot=null;this.result='';this.time=0;
    this.g.input.clear();this.g.hud.renderHints();
    this.g.hud.el.toast.hidden=this.g.hud.el.discovery.hidden=true;
    d.vx=d.vz=d.vy=d.jump=0;d.mode=0;d.walker.root.visible=true;d.climb=null;d.camGrace=0;d.top=null;
    this.g.audio.cue('whistle');this.update(0,{});
  }
  leave(){
    if(!this.active)return;
    const d=this.g.driver;
    this.active=false;this.shot=null;this.elapsed=-1;this.result='';
    this.group.visible=false;
    d.mode=this.prevMode;d.yaw=this.pitch.a;d.pitch=-.11;d.updateCamera(0,{},true);
    d.walker.pivot.rotation.set(0,0,0);d.walker.pose(0,0);
    this.g.hud.renderHints();
  }
  command(cmd){
    if(['context','use'].includes(cmd)){
      if(this.elapsed<0){this.elapsed=0;this.g.input.clear()}
    }else if(['vehicle','cancelKick','jump'].includes(cmd))this.leave();
  }
  showBall(obj){
    const {x,y,z}=obj;
    this.ball.position.set(x,y,z);
    this.shadow.position.set(x,.023,z);
    this.shadow.material.opacity=clamp(.65-.31*y,.16,.63);
  }
  preview(){
    const {jobs,driver}=this.g;
    const target=jobs.step?.kind==='kick'&&!jobs.pin&&jobs.target;
    this.group.visible=!!(target&&distance(driver.position,target)<90);
    if(!this.group.visible)return;
    const pitch=penaltyField[target.id];
    this.group.position.set(pitch.x,this.g.w.floor(target.x,target.z)+.018,pitch.z);
    this.group.rotation.y=-pitch.a;
    this.reticle.visible=this.keeper.root.visible=false;
    this.showBall({x:0,y:R,z:SPOT});
  }
  update(dt,input){
    if(!this.active){this.preview();return}
    const {driver:d,camera:cam,audio,jobs}=this.g,P=this.pitch;
    if(jobs.step?.kind!=='kick'||penaltyField[jobs.target?.id]!==P||jobs.pin||d.driving){
      this.leave();return;
    }
    this.time+=dt;
    const t=this.elapsed=this.elapsed<0?-1:this.elapsed+dt;
    this.group.visible=this.keeper.root.visible=true;
    this.reticle.visible=t<0;
    if(t<0){
      this.aim=clamp(this.aim+((input.turn||input.pan)||0)*dt*4.68,-4.55,4.55);
      this.keeperX=Math.sin(this.time*2.15)*1.51;
    }
    this.reticle.position.set(this.aim,1.37,LINE+.1);
    // The keeper picks a side after the run-up. A well-placed shot can beat the dive.
    const delta=clamp(this.aim-this.keeperX,-1.05,1.05);
    const reach=delta*smoothstep(.57,.98,t);
    const keeper=this.keeper;
    keeper.pose(dt,t<.55?1.12:0);
    keeper.place(this.keeperX+reach,.02,LINE+.68,Math.PI);
    keeper.pelvis.position.y=.848+Math.abs(reach)*.115;
    keeper.pivot.rotation.z=reach*.39;
    for(const {arm,elbow,s} of keeper.arms){
      arm.rotation.z=s*(.87+smoothstep(.435,.85,t)*.745);elbow.rotation.x=.52;
    }
    let run=smoothstep(.017,.433,t),end=smoothstep(.433,.89,t);
    const [x,z]=fieldXY(P,mix(-.855,-.154,run)+end*.149,SPOT+2.32-1.98*run-.87*end);
    Object.assign(d.p,{x,z,y:this.group.position.y,a:P.a+Math.atan(this.aim/11),v:0});
    const walker=d.walker;
    walker.place(d.p.x,d.p.y,d.p.z,d.p.a);
    walker.pose(dt,t>=0&&t<.39?4.7:0);
    if(t>=.22&&t<.91){
      const swing=smoothstep(.22,.492,t),release=1-smoothstep(.5,.91,t);
      const leg=walker.legs[1];
      leg.thigh.rotation.x=mix(-.738,1.44,swing)*release;
      leg.shin.rotation.x=mix(-1.45,-.04,swing)*release;
      leg.foot.rotation.x=-.37*release;
      walker.chest.rotation.z=.281*release;
      // Return to the walker's actual resting arm spread as the leg
      // comes down so neither hand cuts through a wide skirt.
      walker.arms[0].arm.rotation.z=mix(walker.arms[0].arm.rotation.z,-1.24,release);
      walker.arms[1].arm.rotation.z=mix(walker.arms[1].arm.rotation.z,.672,release);
    }
    if(t>=.403&&!this.shot){
      audio.cue('kick');
      this.shot=new PenaltyShot(this.aim,{x:this.keeperX+delta*.93,reach:.85});
    }
    if(this.shot){
      const shot=this.shot;
      shot.update(dt);
      this.ball.rotation.x+=shot.vz*dt/R;
      if(shot.result&&!this.result){
        this.result=shot.result;
        audio.cue(this.result==='Goal!'?'goal':'bump',3);
      }
    }
    this.showBall(this.shot||{x:0,y:R,z:SPOT});
    const rush=smoothstep(.06,1.29,t);
    const [cx,cz]=fieldXY(P,1.22-.85*rush,SPOT+5.52-rush*2.51);
    const [tx,tz]=fieldXY(P,this.aim*.225*rush,LINE+4.71*(1-rush));
    cam.position.set(cx,this.group.position.y+2.17-.52*rush,cz);
    cam.fov=cam.aspect<1?Math.max(53,78-cam.aspect*20):42-rush*6.4;
    cam.updateProjectionMatrix();cam.lookAt(tx,this.group.position.y+.551,tz);
    if(t>2.31){
      if(this.result==='Goal!'){
        this.leave();jobs.advance();
      }else{
        this.elapsed=-1;this.shot=null;this.result='';this.aim=0;
      }
    }
  }
}
