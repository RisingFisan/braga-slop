import * as T from 'three';
import {Batch} from '../render/geometry.js';
import {TILE} from '../world/spatial.js';
import {Aerial,coverageTexture,coverageIndex,coverageGLSL} from './aerial.js';
import {AERIAL_FOG_GLSL,CLOUD_SHADOW_GLSL} from '../render/surfaces.js';
import {appearance} from '../scenery/houses.js';
import {dist2,clamp,smoothstep} from '../core/math.js';

function blockModel(pitched){
  const b=new Batch();
  const top=pitched?.832:1;
  const a=[-.5,top,.5],c=[.5,top,.5],d=[.5,top,-.5],e=[-.5,top,-.5];
  const base=[[.5,0,.5],[.5,0,-.5],[-.5,0,-.5],[-.5,0,.5]];
  const ends=[c,d,e,a];
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    b.face(base[i],base[j],ends[j],ends[i],[0x98969b,0x98969b,0xe6e1d9,0xe6e1d9]);
  }
  if(pitched){
    const l=[-.27,1,0],r=[.27,1,0];
    // Roof faces carry shade only; the per-instance roof colour supplies hue.
    b.face(a,c,r,l,0xffffff);b.face(d,e,l,r,0xfbfbfb);
    b.tri(c,d,r,0xefefef);b.tri(e,a,l,0xf5f5f5);
  }else b.face(a,c,d,e,0xffffff);
  return b.build();
}
// Use each footprint's dominant edge for a compact, oriented silhouette.
// The high detail cells take over near the player. A handful of instances
// add the towers that can be seen over the roofscape from the viewpoints.
function shape(b) {
  const ring=b.rings[0];
  let max=0,c=1,s=0;
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const u=ring[i]-ring[j],v=ring[i+1]-ring[j+1],D=u*u+v*v;
    if(D>max){max=D;c=u/Math.sqrt(D);s=v/Math.sqrt(D)}
  }
  let x=1e5,z=1e5,X=-1e5,Z=-1e5;
  for(let i=0;i<ring.length;i+=2){
    let u=ring[i]*c+ring[i+1]*s,v=ring[i+1]*c-ring[i]*s;
    x=Math.min(x,u);X=Math.max(X,u);z=Math.min(z,v);Z=Math.max(Z,v);
  }
  let width=(X-x)*.936,depth=(Z-z)*.923;
  const yaw=Math.atan2(s,c);
  let u=(x+X)/2,v=(z+Z)/2;
  return [u*c-v*s,u*s+v*c,width,depth,yaw];
}
const extra=[
  [-205,4,5.9,6.1,29,-.29],[-201,20,5.9,6.1,29,-.29],[-189,10,28,21,18,-.29],
  [302,-129,4.6,4.6,32,0],[317,-129,4.6,4.6,32,0],
  [297,-115,40,22,18,.02],[93,-150,9,10,27,0],[78,76,15,20,23,1.05],
  [-293,-228,17,13,22,.96],[-132,213,10.7,10.7,23,-.4],[-49,-432,20,18,22,.11],
  [3985,-528,7,7,28,0],[3988,-511,7,7,28,0],[4007,-521,53,24,17,-.145],
  [4625,904,18,18,36,-.31],[4612,908,31,34,18,-.31],
  [-440,-1429,137,19,33,-.87],[-364,-1341,137,19,33,-.87],
  [310,1250,23,141,16,-.265],[421,1222,23,141,16,-.265],
];
// This pass uses one extra texture fetch per vertex to hide silhouettes only
// where the streamed representation has really been installed. A spherical
// near cut leaves gaps at tile corners and while moving faster than the queue.
function skylineMaterial(coverage,uniforms,lights){
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.streetCover={value:coverage};
    Object.assign(shader.uniforms,uniforms,{
      sunDirection:lights?.sunDirection||{value:new T.Vector3(-0.6,0.64,0.4)},
      daylight:lights?.daylight||{value:1},
      amber:lights?.amber||{value:0},
      gameTime:lights?.gameTime||{value:0},
      outdoor:lights?.outdoor||{value:1},
    });
    const varyings='varying vec4 vFace; varying vec2 vBlock; varying vec3 vWorldPos; varying float vRoof; varying float vRoofShade; varying vec3 vRoofCol;\n';
    shader.vertexShader=coverageGLSL+varyings+'attribute float owner;attribute float roof;attribute float roofShade;attribute vec3 roofCol;uniform sampler2D streetCover;uniform float skylineReach;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',[
        '#include <begin_vertex>',
        'vRoof=roof;vRoofShade=roofShade;vRoofCol=roofCol;',
        'vec2 center=instanceMatrix[3].xz;',
        'float street=texture2D(streetCover,coverageUV(owner)).r;',
        'float dist=distance(cameraPosition.xz,center);',
        'float farScale=1.-smoothstep(skylineReach*.782,skylineReach,dist);',
        'float H=instanceMatrix[1].y;',
        'vec2 side=vec2(length(instanceMatrix[0].xz),length(instanceMatrix[2].xz));',
        'float rise=clamp(side.y*.208,.48,2.7);',
        'if(position.y>.8&&position.y<.9)transformed.y=1.-rise/H;',
        'float lengthWall=dot(abs(normal.xz),side.yx);',
        'float column=(position.x*abs(normal.z)+position.z*abs(normal.x)+.5)*lengthWall;',
        'vFace=vec4(column,transformed.y*H-5.,abs(normal.y),lengthWall);',
        'vBlock=vec2(fract(dot(floor(center),vec2(.197,.151))),dist);',
        'transformed.y*=farScale;',
        'if(street>.003||farScale<.001)transformed.y-=1000.;',
        'vWorldPos=(instanceMatrix*vec4(transformed,1.)).xyz;'
      ].join('\n'));
    shader.fragmentShader=varyings+'uniform float daylight; uniform float amber; uniform float gameTime; uniform float outdoor; uniform vec3 sunDirection;\n'+
      AERIAL_FOG_GLSL+CLOUD_SHADOW_GLSL+shader.fragmentShader
      .replace('#include <color_fragment>',[
        '#include <color_fragment>',
        'if(vRoof>.5)diffuseColor.rgb=vRoofCol*vRoofShade;',
        'float nearAmount=1.-smoothstep(480.,1660.,vBlock.y);',
        'if(vFace.z<.02&&nearAmount>.001){',
          'vec2 grid=vec2(vFace.x*max(1.,floor(vFace.w/2.95+.5))/max(vFace.w,.1),vFace.y/3.09);',
          'vec2 d=abs(fract(grid)-.5);',
          'vec2 aa=clamp(fwidth(grid)*.6,.035,.23);',
          'vec2 pane=1.-smoothstep(vec2(.231,.264)-aa,vec2(.231,.264)+aa,d);',
          'vec2 frameOuter=1.-smoothstep(vec2(.305,.338)-aa,vec2(.305,.338)+aa,d);',
          'float floorMask=smoothstep(.15,.83,vFace.y);',
          'float window=pane.x*pane.y*floorMask;',
          'float surround=max(0.,frameOuter.x*frameOuter.y-pane.x*pane.y)*floorMask;',
          'float mullion=(1.-smoothstep(.022,.022+aa.x,d.x))*window;',
          'float stringCourse=(1.-smoothstep(.035,.035+aa.y,abs(fract(grid.y+.5)-.5)))*floorMask;',
          'float glass=max(0.,window-mullion*.85);',
          'float light=fract(dot(floor(grid),vec2(.417,.695))+vBlock.x);',
          'diffuseColor.rgb*=mix(1.,1.12,surround*nearAmount);',
          'diffuseColor.rgb*=1.-nearAmount*stringCourse*.09;',
          'diffuseColor.rgb*=1.-nearAmount*glass*(.58+.21*light);',
          'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.84,.76),mullion*.42*nearAmount);',
          'diffuseColor.rgb*=.72+.28*smoothstep(-2.,5.5,vFace.y);',
          '#if NUM_DIR_LIGHTS > 0',
          'float night=1.-smoothstep(.15,1.34,directionalLights[0].color.r);',
          'vec3 winDayCol=mix(vec3(.14,.26,.42),vec3(.88,.48,.24),amber);',
          'totalEmissiveRadiance+=winDayCol*glass*nearAmount*(1.-night)*.65;',
          'vec3 winTone=mix(vec3(.88,.44,.12),vec3(1.12,.72,.30),fract(light*5.7));',
          'totalEmissiveRadiance+=winTone*glass*nearAmount*night*step(.692,light)*.85;',
          '#endif',
        '}else if(vFace.z>.01){',
          'float tileFade=1.-smoothstep(.15,.75,length(fwidth(vWorldPos.xz)));',
          'float tileRipple=sin(vWorldPos.x*6.2+vWorldPos.z*6.2)*.5+.5;',
          'diffuseColor.rgb*=(.872+.219*vBlock.x)*(1.+.045*(tileRipple-.5)*tileFade);',
        '}'
      ].join('\n'))
      .replace('#include <lights_fragment_end>',[
        '#include <lights_fragment_end>',
        'if(outdoor>.5)reflectedLight.directDiffuse*=cloudShadow(vWorldPos,normalize(sunDirection),gameTime,daylight);',
      ].join('\n'))
      .replace('#include <tonemapping_fragment>',[
        '#if defined(USE_FOG) && defined(FOG_EXP2)',
        'if(outdoor>.5)gl_FragColor.rgb=applyAerialFog(gl_FragColor.rgb,vWorldPos,cameraPosition,normalize(sunDirection),daylight,amber,fogDensity);',
        '#endif',
        '#include <tonemapping_fragment>',
      ].join('\n'))
      .replace('#include <fog_fragment>','if(outdoor<=.5){\n#include <fog_fragment>\n}');
  };
  return mat;
}

export const SKYLINE_SPAN=1536;
export const skylineCellKey=(cx,cz,pitched)=>((cx+100)*512+cz)*2+pitched;

export class Skyline {
  constructor(scene,w,low,valley=null){
    this.scene=scene;this.w=w;
    this.blocks=[];this.cover=coverageTexture();
    this.tracked=new Map();
    const cells=new Map();
    const owner=(x,z,special=false)=>{
      let id=coverageIndex(Math.floor(x/TILE),Math.floor(z/TILE)),best=332*332;
      if(special&&w.flightSites)for(const [i,t] of w.flightSites.entries()){
        const d=dist2(t.x,t.z,x,z);
        if(d<best){best=d;id=i}
      }
      return id;
    };
    const add=(x,z,width,depth,a,height,stone,pitched,ground,id,roofCol=pitched?0xba603e:0xaaa79f)=>{
      const key=skylineCellKey(Math.floor(x/SKYLINE_SPAN),Math.floor(z/SKYLINE_SPAN),pitched?1:0);
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push([x,z,width,depth,a,height,stone,ground,id,roofCol]);
    };
    for(let b of w.allBuildings){
      if(b.size<4.2||b.type===7||b.height<2.25)continue;
      if(b.size>97&&b.special)continue;
      let [x,z,width,depth,a]=shape(b);
      if(width<2.97||depth<2.11)continue;
      const ap=appearance(w,b);
      const pitched=ap.pitched&&b.size<=34;
      const rise=pitched?clamp(depth*.208,.48,2.7):0;
      add(x,z,width,depth,a,b.height+rise,ap.color,pitched,b.ground,owner(b.x,b.z,b.special),ap.roofCol);
    }
    for(let [x,z,W,D,h,a] of extra)add(x,z,W,D,a,h,0xf2e5d6,true,w.height(x,z),owner(x,z,true),0xb45639);
    const boxes=[blockModel(false),blockModel(true)];
    this.uniforms={skylineReach:{value:low?852:2450}};
    const mat=skylineMaterial(this.cover,this.uniforms,w.flightScenery?.mat?.uniforms);
    const t=new T.Object3D(),color=new T.Color();
    for(let [key,items] of cells){
      const model=boxes[key&1],g=new T.BufferGeometry();
      g.setIndex(model.index);
      for(const [k,v] of Object.entries(model.attributes))g.setAttribute(k,v);
      g.setAttribute('owner',new T.InstancedBufferAttribute(Uint16Array.from(items,b=>b[8]),1));
      // Mark the roof vertices and their shade so the per-instance wall and
      // roof colours can differ without multiplying one into the other.
      const pos=model.attributes.position.array,idx=model.index.array,mcol=model.attributes.color.array;
      const top=key&1?.832:1,roof=new Float32Array(pos.length/3),shade=new Float32Array(pos.length/3).fill(1);
      for(let i=0;i<idx.length;i+=3){
        const i0=idx[i],i1=idx[i+1],i2=idx[i+2];
        if(pos[i0*3+1]>=top-.002&&pos[i1*3+1]>=top-.002&&pos[i2*3+1]>=top-.002){
          for(const k of [i0,i1,i2]){roof[k]=1;shade[k]=mcol[k*3];}
        }
      }
      g.setAttribute('roof',new T.BufferAttribute(roof,1));
      g.setAttribute('roofShade',new T.BufferAttribute(shade,1));
      const roofCol=new Float32Array(items.length*3);
      for(let i=0;i<items.length;i++){
        color.set(items[i][9]??0xba603e);
        roofCol[i*3]=color.r;roofCol[i*3+1]=color.g;roofCol[i*3+2]=color.b;
      }
      g.setAttribute('roofCol',new T.InstancedBufferAttribute(roofCol,3));
      let m=new T.InstancedMesh(g,mat,items.length);
      for(let i=0;i<items.length;i++){
        const [x,z,width,depth,a,h,col,ground]=items[i];
        t.position.set(x,ground-5,z);
        t.rotation.y=-a;
        t.scale.set(width,h+5,depth);t.updateMatrix();
        m.setMatrixAt(i,t.matrix);m.setColorAt(i,color.set(col));
      }
      m.computeBoundingSphere();m.visible=false;
      m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false;
      this.blocks.push(m);scene.add(m);
    }
    this.air=new Aerial(scene,w,this.cover,valley);
  }
  sync(tiles,deadline=0,force=false){
    // Use spare time after nearby intersections. A flight or fast-travel
    // restore starts with the surrounding districts rather than one square.
    let count=force?14:4;
    const end=force?performance.now()+19:deadline;
    do{
      this.air.stream();
    }while(--count&&this.air.pending.length&&performance.now()<end);
    let changed=this.air.changed||this.tracked.size!==tiles.size;
    if(!changed)for(const [id,t] of tiles)if(this.tracked.get(id)!==t){changed=true;break}
    if(changed){
      this.tracked.clear();
      const data=this.cover.image.data;
      data.fill(0);this.air.mark(data,tiles);
      for(const [id,t] of tiles){
        this.tracked.set(id,t);
        const i=Math.floor(id/2048)-1024,j=id%2048-1024;
        // 174 = tile with block metadata, 125 = bare far tile (legacy/test).
        data[coverageIndex(i,j)]=t.userData.lod<3?255:t.userData.blocks?174:125;
      }
      this.cover.needsUpdate=true;
    }
  }
  update(x,z,low,compact=false,agl=0,view){
    const altitude=this.w.height(x,z)+agl;
    const t=smoothstep(29,98,Math.max(altitude,agl*.852)),air=smoothstep(14,101,agl);
    const d=compact?385+2130*t+1160*air:(low?846:2450)+(low?2815:4800)*t+air*(low?712:650);
    this.uniforms.skylineReach.value=d;
    for(let b of this.blocks){
      const o=b.boundingSphere;
      b.visible=!(compact&&t===0)&&dist2(x,z,o.center.x,o.center.z)<(d+o.radius)**2;
    }
    this.air.request(x,z,low,compact,agl,view);
  }
}

