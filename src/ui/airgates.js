import * as T from 'three';
import {TAU,distance,smoothstep,heading} from '../core/math.js';

// A luminous rim, a fine inner rim and four groups of three dash marks.
// Build once and reuse the same geometry for each checkpoint and the H.
export class AirGates {
  constructor(scene){
    this.root=new T.Group();
    this.gold=new T.MeshBasicMaterial({color:0xffbc22,fog:false,depthWrite:false,transparent:true});
    this.white=new T.MeshBasicMaterial({color:0xfff9de,fog:false,depthWrite:false,transparent:true});
    this.ticks=new T.Group();
    this.root.add(new T.Mesh(new T.TorusGeometry(1,.024,7,96),this.gold));
    this.root.add(new T.Mesh(new T.TorusGeometry(.943,.0062,5,96),this.white),this.ticks);
    const tick=new T.BoxGeometry(.091,.043,.018);
    for(let i=0;i<4;i++)for(let j of [-1,0,1]){
      const a=i*TAU*.25+j*.085;
      const mesh=new T.Mesh(tick,this.white);
      mesh.position.set(Math.cos(a)*1.066,Math.sin(a)*1.066,0);
      mesh.rotation.z=a;if(j)mesh.scale.x=.54;
      this.ticks.add(mesh);
    }
    const col=new T.CylinderGeometry(.421,.326,3.8,40,1,true);
    col.translate(0,1.9,0);col.rotateX(Math.PI*.5);
    this.pillar=new T.Mesh(col,new T.ShaderMaterial({
      depthWrite:false,side:T.DoubleSide,transparent:true,
      vertexShader:'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying float h;void main(){gl_FragColor=vec4(1.,.72,.1,.325*(1.-smoothstep(.0,.996,h)));}'
    }));
    this.root.add(this.pillar);
    this.root.visible=false;scene.add(this.root);
  }
  update(step,p,t,guide){
    const visible=!!(guide&&step?.point?.flight&&p.spec?.flight);
    this.root.visible=visible;
    if(!visible)return;
    const {point:q,radius}=step,d=distance(q,p);
    const pad=q.pad;
    if(!pad&&d>1840){this.root.visible=false;return}
    this.root.position.set(q.x,q.y+(pad?.085:0),q.z);
    const scale=pad?9.18:radius;
    this.root.scale.setScalar(scale);
    this.pillar.visible=!!(pad&&d>47);
    if(pad)this.root.rotation.set(-Math.PI*.5,0,0);
    else this.root.rotation.set(0,-heading(q.x-p.x,q.z-p.z),0);
    this.ticks.rotation.z=t*.121;
    const opacity=pad?.98:1-smoothstep(1530,1840,d);
    this.gold.opacity=opacity*(.912+.084*Math.sin(t*3));
    this.white.opacity=opacity;
  }
}

