import * as T from 'three';
import {Batch} from '../render/geometry.js';
import {TAU,clamp,smoothstep,rng,dist2,mix,angDamp} from '../core/math.js';

// Each jet stores its endpoints in world coordinates. Individual droplets
// leave the spout on a parabola, spreading into mist as they come down.
export function spray(jets,{uniforms}){
  const r=rng(266023);
  const position=[],dest=[],phase=[];
  for(const [a,b,h,density=1] of jets){
    const count=Math.floor((18+h*25)*density);
    for(let i=0;i<count;i++){
      const d=(.025+r()*.21);
      position.push(...a);
      dest.push(b[0]+(r()-.5)*d*2,h*(.926+r()*.157),b[2]+(r()-.5)*d*2);
      phase.push(i/count,r()*.28+.85,r(),Math.sqrt(density));
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('destination',new T.Float32BufferAttribute(dest,3));
  geo.setAttribute('seed',new T.Float32BufferAttribute(phase,4));
  const mat=new T.ShaderMaterial({
    uniforms:{gameTime:uniforms.gameTime,daylight:uniforms.daylight,amber:uniforms.amber||{value:0}},
    depthWrite:false,transparent:true,toneMapped:true,
    vertexShader:[
      'uniform float gameTime;attribute vec3 destination;attribute vec4 seed;varying float alpha;',
      'void main(){',
      'float t=fract(gameTime*seed.y*sqrt(1.226/destination.y)+seed.x);',
      'vec3 p=position;p.xz=mix(p.xz,destination.xz,t);',
      'p.y+=4.*destination.y*t*(1.-t);',
      'p.xz+=vec2(.055,-.044)*t*sin(gameTime*2.+t*7.+seed.z);',
      'vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;',
      'gl_PointSize=clamp((16.+seed.z*28.)*seed.w/max(-mv.z,.15),.85,8.5);',
      'float fade=.18/(seed.w*seed.w);',
      'alpha=(.36+.34*seed.z)*smoothstep(0.,fade,t)*(1.-smoothstep(1.-fade,1.,t))*(1.-smoothstep(42.,95.,-mv.z));',
      '}'
    ].join('\n'),
    fragmentShader:[
      'uniform float daylight;uniform float amber;varying float alpha;',
      'void main(){float r=length(gl_PointCoord-.5);float blob=exp(-r*r*14.)*(1.-smoothstep(.35,.5,r));',
      'vec3 col=mix(vec3(.24,.29,.38),mix(vec3(.96,.99,1.04),vec3(1.12,.86,.64),amber*.7),daylight);',
      'gl_FragColor=vec4(col,alpha*blob);',
      '#include <tonemapping_fragment>',
      '#include <colorspace_fragment>}'
    ].join('\n')
  });
  const result=new T.Points(geo,mat);
  result.frustumCulled=false;result.renderOrder=1;
  return result;
}

const squares=[
  [-369.8,-23.9,3],[-430,4,5],[-234.5,17.3,4],[-107.57,-71.54,4],
  [-257.22,-123.94,4],[-62.572,-151.4,3],[171.48,-159.33,6],[140.77,-149.49,5],
  [225.834,-164.6,4],[238.5,18.55,3],[3954.8,-514.27,6],[4572,919.7,5],
  [440.1,987.1,4],[-731.2,110.79,4],[2228.151,-981.78,4],
];

function pigeon(){
  const b=new Batch();
  b.ell(0,.154,-.016,.087,.095,.15,0x899198,8,5);
  b.ell(0,.219,-.08,.063,.078,.073,0x335458,8,4);
  b.ell(0,.28,-.091,.055,.059,.063,0x434956,8,4);
  b.ell(0,.278,-.158,.02,.016,.045,0xdb9258,5,3);
  b.box(0,.148,.157,.109,.032,.165,0x3c4656);
  for(const s of [-1,1]){
    b.ell(s*.035,.295,-.124,.012,.011,.012,0x242427,5,3);
    b.ell(s*.057,.164,.035,.038,.071,.132,0x586371,7,5);
    b.beam([s*.027,.111,.045],[s*.028,.022,.03],.014,.016,0xc05838);
    b.box(s*.028,.018,.009,.025,.014,.078,0xcc6c44);
  }
  return b.build();
}
function wing(){
  const b=new Batch();
  const a=[0,.005,-.059],c=[.152,.025,-.091],d=[.323,.006,.026],e=[.278,.003,.121],f=[.01,0,.117];
  b.face(a,c,e,f,0x67788b);b.tri(c,d,e,0x3b414a);
  b.tri([.162,.023,-.067],[.177,.033,.08],[.201,.031,.083],0x293045);
  return b.build();
}
// A few resident pigeons in large pedestrian spaces. Each bird has a perch,
// a small foraging radius and a short flight triggered by approaching traffic.
export class Pigeons{
  constructor(scene,w,mat){
    const r=rng(329861);
    this.w=w;this.birds=[];
    for(const [x,z,n] of squares){
      for(let j=0;j<n;j++){
        const a=x+(r()-.5)*3.81,b=z+(r()-.5)*3.12;
        if(w.blocked(a,b,.65)||w.water(a,b))continue;
        this.birds.push({x:a,z:b,y:w.floor(a,b)+.034,id:r()*TAU,size:.91+.32*r(),a:r()*TAU,flight:-1});
      }
    }
    const add=(g,n)=>{
      const m=new T.InstancedMesh(g,mat.main?._instanced||mat.main,n);
      m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      m.castShadow=true;m.receiveShadow=true;m.count=0;scene.add(m);return m;
    };
    this.bodies=add(pigeon(),this.birds.length);this.wings=add(wing(),this.birds.length*2);
    this.o=new T.Object3D();this.tip=new T.Object3D();
  }
  update(g,dt){
    const {driver,atmo,t,data}=g,p=driver.position,o=this.o,tip=this.tip;
    const active=data.activity!=='off'&&atmo.daylight>.23;
    let n=0,m=0;
    if(active)for(const b of this.birds){
      const d=dist2(p.x,p.z,b.x,b.z);
      if(d>(data.low?32:61)**2){b.flight=-1;continue}
      const q=t*.67+b.id,walk=smoothstep(.04,.44,Math.cos(q));
      let x=b.x+.375*Math.sin(q),z=b.z+.35*Math.cos(q),y=b.y+.009*walk*Math.sin(q*24);
      let pitch=-.238*(1-walk)*Math.max(0,Math.sin(t*5+b.id));
      let roll=0;
      if(d<(driver.driving?8.2:2.91)**2&&b.flight<0){
        b.flight=0;b.dir=Math.atan2(b.x-p.x,p.z-b.z);
      }
      if(b.flight>=0){
        b.flight+=dt;
        const u=Math.min(1,b.flight/(3.5+b.id*.14));
        const rise=Math.sin(u*Math.PI),a=b.dir+u*Math.PI;
        x=b.x+Math.sin(a)*rise*5.49;z=b.z-Math.cos(a)*rise*5.49;
        y=b.y+rise*(2.5+b.id*.293);
        b.a=a+u*Math.PI;roll=rise*.41;pitch=Math.cos(u*Math.PI)*.38;
        if(u>=1){
          b.flight=d<12?.04:-1;
          b.dir+=.62;
        }
      }else b.a=angDamp(b.a,q+.857,1.5,dt);
      o.position.set(x,y,z);o.rotation.set(pitch,-b.a,roll,'YXZ');
      o.scale.setScalar(b.size);o.updateMatrix();this.bodies.setMatrixAt(n++,o.matrix);
      if(b.flight>=0)for(let s of [-1,1]){
        tip.position.set(.058*s,.211,0);
        tip.rotation.set(0,s<0?Math.PI:0,s*(.24+.92*Math.sin(t*41+b.id)),'ZXY');
        tip.updateMatrix();tip.matrix.premultiply(o.matrix);
        this.wings.setMatrixAt(m++,tip.matrix);
      }
    }
    this.bodies.count=n;this.bodies.visible=n>0;
    this.wings.count=m;this.wings.visible=m>0;
    if(n)this.bodies.instanceMatrix.needsUpdate=true;
    if(m)this.wings.instanceMatrix.needsUpdate=true;
  }
}
