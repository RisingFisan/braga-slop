import * as T from 'three';
import earcut from 'earcut';
import {POOL,RESERVOIR,TANK,RIVER,CREEK,sharedEdge} from '../world/hydrology.js';
import {fountain} from '../world/sites/republica.js';
import {Batch,tint} from './geometry.js';
import {S,SKY_COLOR_GLSL,PUDDLE_GLSL} from './surfaces.js';
import {rng,hash,TAU,clamp,mix} from '../core/math.js';

const wakeCount=8;
const vertex=[
  'attribute float body;',
  'varying float vKind; varying vec3 vWorld; varying vec4 vReflect;',
  'uniform mat4 reflection;uniform float gameTime;',
  'void main(){',
  ' vWorld=position;vKind=body;',
  ' vWorld.y+=.012*sin(position.x*1.72+gameTime*1.94)+.007*cos(position.z*1.42+gameTime*1.24);',
  ' vReflect=reflection*vec4(vWorld,1.);',
  ' gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);',
  '}'
].join('\n');
const fragment=[
  'varying float vKind; varying vec3 vWorld; varying vec4 vReflect;',
  'uniform sampler2D reflectionMap;uniform sampler2D ripples;',
  'uniform float gameTime;uniform float daylight;uniform float amber;uniform float planeY;',
  `uniform vec4 wakes[${wakeCount}];uniform vec3 fountain;`,
  'uniform vec3 sunDirection;uniform vec3 fogCol;uniform vec4 weather;',
  SKY_COLOR_GLSL,
  PUDDLE_GLSL,
  'void main(){',
  ' float t=gameTime;float water=vKind;',
  ' vec3 eye=cameraPosition-vWorld;float depth=length(eye);eye/=max(depth,.001);',
  ' vec2 p=vWorld.xz;vec2 flow=water==2.||water==4.?vec2(.036,-.018):vec2(.013,.009);',
  ' vec2 a=texture2D(ripples,p*.073+flow*t).xy-.5;',
  ' vec2 b=texture2D(ripples,(p.yx+vec2(.5,.2))*.171-vec2(.024,.018)*t).yx-.5;',
  ' vec2 c=texture2D(ripples,p*.317-flow.yx*t).xy-.5;',
  ' vec2 slope=vec2(0.);float ring=0.;',
  ' if(depth<55.){',
  `  for(int i=0;i<${wakeCount};i++){`,
  '   vec4 pulse=wakes[i];float age=t-pulse.z;',
  '   if(age<0.||age>2.2)continue;',
  '   vec2 offset=p-pulse.xy;float r=length(offset);',
  '   float front=r-1.68*age+.09*(a.x+b.y);',
  '   if(front>.32||front< -1.12)continue;',
  '   float envelope=pulse.w*exp(-6.*(front+.25)*(front+.25))*(1.-smoothstep(.15,2.2,age))*(1.-smoothstep(.13,.32,front));',
  '   float phase=front*16.-age*2.;',
  '   slope+=offset/max(.08,r)*cos(phase)*envelope;',
  '   ring+=max(0.,sin(phase))*envelope;',
  '  }',
  // Disturb the basin continuously where the inner sprays land.
  '  vec2 radial=p-fountain.xy;float radius=length(radial);',
  '  if(radius<fountain.z){',
  '   float phase=radius*10.-t*6.+a.x*2.;',
  '   float energy=.32*(1.-smoothstep(2.,fountain.z,radius));',
  '   slope+=radial/max(.1,radius)*cos(phase)*energy;',
  '   ring+=max(0.,sin(phase))*energy;',
  '  }',
  ' }',
  ' vec2 d=(a*.48+b*.34+c*.18)*(water==0.?.34:.52)+slope*.23+rainRippleGrad(p,t,weather.z)*.45;',
  ' vec3 n=normalize(vec3(d.x,1.,d.y));vec3 ray=reflect(-eye,n);',
  ' float facing=clamp(dot(n,eye),0.,1.);',
  ' float gloss=.025+.975*pow(1.-facing,4.6);',
  ' if(water==1.)gloss*=.14;',
  ' vec3 base=water==0.?vec3(.014,.145,.22):water==1.?vec3(.045,.19,.085):water==3.?vec3(.012,.082,.105):vec3(.015,.088,.094);',
  ' float bedWave=sin(dot(p,vec2(.35,.391))+t*.47)*0.5+0.5;',
  ' base*=.82+.32*a.y+.14*bedWave;',
  ' vec3 sunN=normalize(sunDirection);',
  ' base*=mix(vec3(.035,.048,.085),vec3(.95,.98,1.),daylight);',
  ' vec3 refl=skyEval(vec3(ray.x,max(ray.y,.01),ray.z),sunN,daylight,amber);',
  ' refl=mix(refl,mix(vec3(.028,.032,.042),vec3(.42,.47,.54),daylight),weather.x*.62);',
  ' refl*=mix(.55,1.,smoothstep(-.02,.14,ray.y));',
  ' vec2 uv=vReflect.xy/max(.001,vReflect.w);',
  ' float border=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));',
  ' if(abs(planeY-vWorld.y)<.22&&border>0.0){',
  '  vec2 duv=d*(.048+.024*gloss);',
  '  vec3 reflected=texture2D(reflectionMap,clamp(uv+duv,.002,.998)).rgb;',
  '  reflected*=mix(vec3(.88,.96,1.),vec3(1.),gloss);',
  '  refl=mix(refl,reflected,smoothstep(0.,.04,border));',
  ' }',
  ' vec3 liquid=mix(base,refl,clamp((water==0.?.22:.14)+.86*gloss,.12,.94));',
  ' float shine=max(dot(ray,sunN),0.);',
  ' float caustic1=smoothstep(.34,.52,abs(a.x)+abs(b.y)*.72);',
  ' float caustic2=smoothstep(.38,.58,abs(b.x-c.y)+abs(c.x)*.65);',
  ' float caustic=(caustic1*.65+caustic2*.45)*(1.-smoothstep(8.,75.,depth));',
  ' liquid+=vec3(.055,.105,.125)*caustic*(water==0.?1.35:1.0)*daylight*(1.-weather.x*.6);',
  ' liquid+=vec3(.13,.22,.24)*min(1.,ring)*mix(.13,1.,daylight);',
  ' liquid+=vec3(.018,.15,.13)*pow(max(0.,dot(-eye,sunN)),3.6)*(1.-facing)*daylight;',
  ' float foamCrest=smoothstep(.32,.56,abs(a.x+b.y))*(water==2.||water==4.?.085:.035)*daylight*(1.-smoothstep(10.,65.,depth));',
  ' liquid+=vec3(.20,.24,.26)*foamCrest;',
  ' vec3 glitterCol=mix(vec3(1.,.94,.78),vec3(1.30,.64,.25),amber);',
  ' liquid+=glitterCol*daylight*(1.-weather.x*.75)*(pow(shine,540.)*7.5+pow(shine,48.)*.34);',
  ' float moonShine=max(dot(ray,normalize(-sunN)),0.);',
  ' liquid+=vec3(.35,.45,.70)*(pow(moonShine,120.)*.42+pow(moonShine,24.)*.06)*(1.-daylight);',
  ' float fog=1.-exp(-depth*depth*.0000017);',
  ' vec3 eyeDir=(vWorld-cameraPosition)/max(depth,.001);',
  ' vec3 scatterCol=skyEval(normalize(vec3(eyeDir.x,clamp(eyeDir.y,.015,.45),eyeDir.z)),sunN,daylight,amber);',
  ' gl_FragColor=vec4(mix(liquid,scatterCol,fog),1.);',
  ' #include <tonemapping_fragment>',
  ' #include <colorspace_fragment>',
  '}'
].join('\n');

function rippleMap(){
  const n=192,values=new Float32Array(n*n),pixels=new Uint8Array(n*n*4);
  const r=rng(1891);
  // A seamless field of intersecting wave trains. Use its gradients as
  // normals, then scroll three different scales across the surface.
  for(let k=0;k<47;k++){
    const angle=r()*TAU,freq=3+r()*26;
    const dx=Math.round(Math.sin(angle)*freq),dz=Math.round(Math.cos(angle)*freq);
    const phase=r()*TAU;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++)
      values[i*n+j]+=Math.sin((j*dx+i*dz)/n*TAU+phase)/freq;
  }
  const get=(i,j)=>values[((i+n)%n)*n+(j+n)%n];
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const offset=(i*n+j)*4;
    pixels[offset]=clamp(127.5+(get(i,j+1)-get(i,j-1))*173,0,255);
    pixels[offset+1]=clamp(127.5+(get(i+1,j)-get(i-1,j))*173,0,255);
    pixels[offset+2]=240;pixels[offset+3]=255;
  }
  const tex=new T.DataTexture(pixels,n,n);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;
  tex.needsUpdate=true;return tex;
}

function bank(w,b,area,x,z,X,Z,y,Y,detail){
  const u=X-x,v=Z-z,d=Math.hypot(u,v);
  if(d<.003||sharedEdge(x,z,X,Z))return;
  const pool=area.kind===TANK;
  const creek=area.kind===CREEK;
  const broad=area.kind===RESERVOIR;
  const cap=pool?.053:broad?.54:.184;
  const dx=v/d,dz=-u/d;
  const p=w.height(x,z),q=w.height(X,Z);
  const color=pool?0xe8e0ca:creek?0x616d57:broad?0x99805a:0x857a66;
  const a=[x+dx*cap,p+.056,z+dz*cap],c=[X+dx*cap,q+.056,Z+dz*cap];
  const e=[x-dx*cap*.24,y-.32,z-dz*cap*.24],f=[X-dx*cap*.24,Y-.32,Z-dz*cap*.24];
  const deep=tint(color,pool?.7:.45);
  b.face(a,c,f,e,[color,color,deep,deep],pool?S.stone:S.granite,[0,0,d*.466,0,d*.466,1,0,1]);
  // Caps and a vertical skirt hide the gap between the analytic bank
  // and a lower resolution terrain cell at the water's edge.
  b.face([x,p+.061,z],[X,q+.061,Z],c,a,color,S.stone,[0,0,d,0,d,.2,0,.2]);
  b.face([x,p+.066,z],[X,q+.066,Z],[X,Y-.5,Z],[x,y-.5,z],color,S.granite);
  if(pool||!detail||d<.61||area.kind===POOL&&Math.abs(area.x-405)<65&&Math.abs(area.z-1013)<65)return;
  const r=rng(hash(x*100,z*100));
  if(r()<.48){
    const t=r(),u=mix(x,X,t),v=mix(z,Z,t),h=mix(y,Y,t);
    if(w.nearestRoad(u,v,{maxKind:9,limit:1.55}))return;
    b.ell(u,h+.015,v,.199+r()*.4,.116+r()*.19,.224+r()*.28,tint(0x887b62,.74+r()*.49),6,4);
    if(r()>.44)for(let k=0;k<5;k++){
      const ax=u+r()*.43-.215,az=v+r()*.43-.215;
      b.beam([ax,h-.08,az],[ax+r()*.317-.158,h+.26+r()*.47,az+r()*.34-.17],.031,.049,tint(0x6a8638,.81+r()*.42));
    }
  }
}

export function aquaticTile(w,materials,group,tx,tz,lod){
  const bodies=w.hydro.cell(tx,tz);
  if(!bodies)return;
  const p=[],kind=[],index=[],banks=new Batch();
  for(let area of bodies){
    const holes=[],flat=[],base=p.length/3;
    for(let [r,ring] of area.rings.entries()){
      if(r)holes.push(flat.length/2);
      for(let j=0;j<ring.length;j+=2){
        const x=ring[j],z=ring[j+1],X=ring[(j+2)%ring.length],Z=ring[(j+3)%ring.length];
        const steps=Math.ceil(Math.hypot(X-x,Z-z)/(area.y!==undefined?5.25:3.72));
        let ax=x,az=z,ay=w.hydro.level(area,x,z);
        for(let i=1;i<=steps;i++){
          const bx=mix(x,X,i/steps),bz=mix(z,Z,i/steps),by=w.hydro.level(area,bx,bz);
          if(lod<3&&!area.rim)bank(w,banks,area,ax,az,bx,bz,ay,by,lod===0);
          p.push(ax,ay,az);kind.push(area.kind);flat.push(ax,az);
          ax=bx;az=bz;ay=by;
        }
      }
    }
    const ids=earcut(flat,holes);
    for(let i of ids)index.push(i+base);
  }
  if(index.length){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('body',new T.Float32BufferAttribute(kind,1));g.setIndex(index);
    const surface=new T.Mesh(g,materials.water);
    surface.layers.set(2);
    surface.name='Water · '+tx+' '+tz;
    group.add(surface);
  }
  if(banks.tex.length)group.add(banks.mesh(materials.main,false,true));
}

// One shared reflection pass, restricted to large, visible, level bodies.
// The oblique near plane removes everything beneath the reflecting surface.
export class WaterView{
  constructor(g){
    this.game=g;
    g.camera.layers.enable(2);
    this.cam=new T.PerspectiveCamera();
    this.dir=new T.Vector3();this.normal=new T.Vector3(0,1,0);this.target=new T.Vector3();
    this.plane=new T.Plane();this.clip=new T.Vector4();this.q=new T.Vector4();
    this.uv=new T.Matrix4();this.frustum=new T.Frustum();this.m=new T.Matrix4();
    this.box=new T.Box3();
    this.lastPosition=new T.Vector3();this.lastRotation=new T.Quaternion();
    this.lastProjection=new T.Matrix4();
    const u=this.uniforms={
      gameTime:g.mat.uniforms.gameTime||{value:g.t||0},daylight:g.mat.uniforms.daylight||{value:1},
      amber:g.atmo.uniforms.amber||{value:0},sunDirection:g.atmo.uniforms.sunDirection,
      fogCol:{value:g.scene.fog.color},ripples:{value:rippleMap()},planeY:{value:-9000},
      wakes:{value:Array.from({length:wakeCount},()=>new T.Vector4(0,0,-10,0))},
      fountain:{value:new T.Vector3(fountain.x,fountain.z,fountain.inner)},
      weather:g.mat.uniforms.weather,reflection:{value:this.uv},reflectionMap:{value:null}
    };
    this.wakeIndex=0;
    g.mat.water=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,toneMapped:true});
  }
  update(){
    const game=this.game,{w,camera,renderer,scene,driver}=game;
    const viewer=camera.position,p=driver.position,u=this.uniforms;
    // Keep each impulse at its point of contact after the player moves on.
    const wet=driver.swimming||driver.wading,t=u.gameTime.value;
    if(wet){
      const last=u.wakes.value[this.wakeIndex];
      const travel=Math.hypot(p.x-last.x,p.z-last.y);
      const entry=!this.wet||travel>3;
      if(entry||travel>.53&&t-last.z>.23){
        this.wakeIndex=(this.wakeIndex+1)%wakeCount;
        u.wakes.value[this.wakeIndex].set(p.x,p.z,t,entry?1.5:driver.swimming?.92:.67);
      }
    }
    this.wet=wet;
    if(!(game.data.reflections??!game.data.low)||game.software){
      this.buffer?.dispose();this.buffer=null;
      u.reflectionMap.value=null;u.planeY.value=-9000;return;
    }
    const agl=game.city?.agl||0;
    const x=Math.floor(viewer.x/96),z=Math.floor(viewer.z/96);
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    let closest=180**2,level=null;
    for(let i=x-2;i<=x+2;i++)for(let j=z-2;j<=z+2;j++){
      const areas=w.hydro.cell(i,j);
      if(!areas)continue;
      for(let a of areas){
        const pool=a.kind===POOL;
        if(a.kind!==RESERVOIR&&(!pool||a.lake.area<145))continue;
        if(a.y>=viewer.y-.038||viewer.y-a.y>(pool?22:38))continue;
        const d=Math.max(0,viewer.x-a.maxX,a.minX-viewer.x)**2+Math.max(0,viewer.z-a.maxZ,a.minZ-viewer.z)**2;
        if(d>closest||(pool&&d>95**2))continue;
        this.box.min.set(a.minX,a.y-.06,a.minZ);this.box.max.set(a.maxX,a.y+.06,a.maxZ);
        if(this.frustum.intersectsBox(this.box)){level=a.y;closest=d}
      }
    }
    if(level===null){u.planeY.value=-9000;return}
    // Reuse a still view briefly. A turn, a moving vehicle or a change
    // of lens needs a new reflection and projection in the same frame.
    const interval=agl>18?.055:.028;
    if(this.last===level&&game.t-this.when<interval&&u.planeY.value===level&&
      (agl>18||viewer.distanceToSquared(this.lastPosition)<.0016&&
      Math.abs(camera.quaternion.dot(this.lastRotation))>.999998&&
      camera.projectionMatrix.equals(this.lastProjection)))return;
    this.lastPosition.copy(viewer);this.lastRotation.copy(camera.quaternion);
    this.lastProjection.copy(camera.projectionMatrix);
    this.last=level;this.when=game.t;u.planeY.value=level;
    if(!this.buffer){
      const gl=renderer.getContext?.();
      const hf=!!(renderer.capabilities?.isWebGL2&&(gl?.getExtension?.('EXT_color_buffer_float')||gl?.getExtension?.('EXT_color_buffer_half_float')));
      this.buffer=new T.WebGLRenderTarget(768,480,hf?{type:T.HalfFloatType}:undefined);
      this.buffer.texture.name='Braga water reflections';u.reflectionMap.value=this.buffer.texture;
    }
    const mirror=this.cam;
    mirror.position.set(viewer.x,2*level-viewer.y,viewer.z);
    mirror.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(this.normal);
    camera.getWorldDirection(this.dir).reflect(this.normal);
    mirror.lookAt(this.target.copy(mirror.position).add(this.dir));
    mirror.far=camera.far;mirror.near=camera.near;
    mirror.updateMatrixWorld(true);
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    this.uv.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1);
    this.uv.multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
    const plane=this.plane.set(this.normal,-level+.025).applyMatrix4(mirror.matrixWorldInverse);
    const clip=this.clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const E=mirror.projectionMatrix.elements;
    this.q.set((Math.sign(clip.x)+E[8])/E[0],(Math.sign(clip.y)+E[9])/E[5],-1,(1+E[10])/E[14]);
    clip.multiplyScalar(2/clip.dot(this.q));
    E[2]=clip.x;E[6]=clip.y;E[10]=clip.z+1-.000016;E[14]=clip.w;
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    const shadow=renderer.shadowMap.autoUpdate,sun=game.atmo.sun.shadow,need=sun.needsUpdate;
    const sunFar=game.atmo.sunFar?.shadow,needFar=sunFar?.needsUpdate;
    const old=renderer.getRenderTarget(),sky=game.atmo.sky;
    renderer.shadowMap.autoUpdate=false;sun.needsUpdate=false;if(sunFar)sunFar.needsUpdate=false;
    const hidden=[];
    const hide=o=>{if(o?.visible){o.visible=false;hidden.push(o)}};
    hide(game.markers?.group);hide(game.guide?.mesh);hide(game.weather?.rainMesh);
    if(game.traffic){
      for(const p of game.traffic.people)hide(p.root);
      hide(game.traffic.crowd?.group);
    }
    hide(game.pigeons?.bodies);hide(game.pigeons?.wings);
    const sc=game.city?.scenery;
    hide(sc?.grass?.mesh);
    if(sc?.types)for(const k in sc.types)hide(sc.types[k]?.detail?.mesh);
    sky.position.copy(mirror.position);
    try{
      renderer.setRenderTarget(this.buffer);renderer.render(scene,mirror);
    }finally{
      renderer.setRenderTarget(old);sky.position.copy(viewer);
      for(const o of hidden)o.visible=true;
      renderer.shadowMap.autoUpdate=shadow;sun.needsUpdate=need;if(sunFar)sunFar.needsUpdate=needFar;
    }
  }
}
