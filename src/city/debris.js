import * as T from 'three';
import {clamp,TAU} from '../core/math.js';

const COLORS={
  wood:[0x8a4b30,0x6e3a25,0x9a5a3a,0x2b3033],
  metal:[0x4a5554,0x7c8784,0x2f3c3b,0xd4d8d2],
  plastic:[0x33803f,0x3f8f4a,0x6f7c72,0x2c3433],
  clay:[0xa8583a,0xc4704b,0x8c4630],
  stone:[0xb5ad9e,0x9d9587,0x8a8378],
};

// Short-lived rigid fragments for a destroyed street prop. One instanced box
// mesh covers every piece, keeping the cost bounded on a busy street.
export class Debris{
  constructor(scene){
    this.max=96;this.items=[];
    this.mesh=new T.InstancedMesh(
      new T.BoxGeometry(1,1,1),
      new T.MeshBasicMaterial({toneMapped:true}),
      this.max
    );
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.frustumCulled=false;
    this.mesh.visible=false;
    this.mesh.count=0;
    scene.add(this.mesh);
    this.o=new T.Object3D();
    this.color=new T.Color();
  }
  spawn(obj,impact=0){
    const palette=COLORS[obj.material]||COLORS.metal;
    const r=Math.random,n=obj.kind==='bench'?10:obj.kind==='recycling'?8:6;
    const fx=Math.sin(obj.a||0),fz=-Math.cos(obj.a||0);
    for(let i=0;i<n;i++){
      if(this.items.length>=this.max)this.items.shift();
      const a=r()*TAU,s=2.4+r()*4.4+clamp(impact*.23,0,3.4);
      const size=.07+r()*.12;
      this.items.push({
        x:obj.x+(r()-.5)*(obj.halfW?obj.halfW*1.5:.7),
        y:(obj.y||0)+.12+r()*(obj.height||.8),
        z:obj.z+(r()-.5)*(obj.halfD?obj.halfD*1.5:.7),
        ground:(obj.y||0)+.02,
        vx:Math.cos(a)*s*.42+fx*impact*.21,
        vy:1.6+r()*3.8+clamp(impact*.18,0,2.4),
        vz:Math.sin(a)*s*.42+fz*impact*.21,
        rx:r()*TAU,ry:r()*TAU,rz:r()*TAU,
        sx:size*(.7+r()*1.3),sy:size*(.4+r()*.8),sz:size*(.7+r()*1.3),
        life:1.4+r()*1.3,
        color:palette[(r()*palette.length)|0],
      });
    }
  }
  update(dt){
    if(!this.items.length){
      if(this.mesh.count){this.mesh.count=0;this.mesh.visible=false}
      return;
    }
    let n=0;
    for(let i=this.items.length-1;i>=0;i--){
      const p=this.items[i];
      p.life-=dt;
      if(p.life<=0){this.items.splice(i,1);continue}
      p.vy-=9.81*dt;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      p.rx+=p.vx*dt*2.1;p.ry+=p.vy*dt*.7;p.rz+=p.vz*dt*2.1;
      if(p.y<p.ground){
        p.y=p.ground;p.vy*=-.32;p.vx*=.63;p.vz*=.63;
      }
    }
    const o=this.o;
    for(const p of this.items){
      o.position.set(p.x,p.y,p.z);
      o.rotation.set(p.rx,p.ry,p.rz);
      const fade=Math.min(1,p.life*1.8);
      o.scale.set(p.sx*fade,p.sy*fade,p.sz*fade);
      o.updateMatrix();
      this.mesh.setMatrixAt(n,o.matrix);
      this.mesh.setColorAt(n,this.color.setHex(p.color));
      n++;
    }
    this.mesh.count=n;this.mesh.visible=n>0;
    this.mesh.instanceMatrix.needsUpdate=true;
    if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true;
  }
}
