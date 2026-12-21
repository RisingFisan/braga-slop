import * as T from 'three';
import earcut from 'earcut';
import {Batch} from '../render/geometry.js';
import {hasPropGround} from '../world/objects.js';
import {cellKey,TILE,inCentre} from '../world/spatial.js';
import {house} from '../scenery/houses.js';
import {warehouse} from '../scenery/shops.js';
import {MUNICIPAL,MAIO} from '../world/sites/pitches.js';
import {patchAtmosphere} from '../render/surfaces.js';
import {hash,inside,rng,smoothstep,TAU} from '../core/math.js';

const SPAN=TILE*4;
// Logical cells outside the survey are never referenced by the street LOD.
// The first row tracks named landmarks, whose footprint can cover many cells.
const grid=192;
export const coverageIndex=(tx,tz)=>(tz+grid/2)*grid+tx+grid/2;
export const coverageGLSL=[
  'vec2 coverageUV(float id){return (vec2(mod(id,192.),floor(id/192.))+.5)/192.;}',
  'vec2 coverageUV(vec2 world){return (floor(world/96.)+96.5)/192.;}'
].join('\n')+'\n';
export function coverageTexture(){
  const tex=new T.DataTexture(new Uint8Array(grid*grid),grid,grid,T.RedFormat);
  tex.minFilter=tex.magFilter=T.NearestFilter;tex.needsUpdate=true;
  return tex;
}

// A 384 m district spans sixteen normal street cells. Only the districts
// under the helicopter are cached. Their cut-outs use the same hydrology as
// the street meshes, so the water can remain a separate surface in the air.
function trees(w,x,z,areas,far){
  const list=[],X=x+SPAN,Z=z+SPAN;
  const within=(a,b)=>a>=x&&a<X&&b>=z&&b<Z;
  const put=(a,b,scale,pine=false)=>{
    if(!within(a,b)||!hasPropGround(w,a,b)||(far&&(hash(a*41,b*11)&3)===0))return;
    if(Math.abs(a-MUNICIPAL.x)<122&&Math.abs(b-MUNICIPAL.z)<119)return;
    if(a>3815&&a<4040&&b>-553&&b<-480)return;
    list.push({x:a,z:b,y:w.height(a,b),scale,pine});
  };
  for(let p of w.points.query(x+SPAN/2,z+SPAN/2,SPAN/2)){
    if(p.kind>1)continue;
    const r=rng(hash(p.x*7,p.z*17));
    if(p.kind!==1)r();
    put(p.x,p.z,.78+r()*.59,p.kind===1);
  }
  for(const p of w.furniture?.query(x+SPAN/2,z+SPAN/2,SPAN/2)||[]){
    if(p.kind==='tree')put(p.x,p.z,p.scale);
  }
  const seen=new Set();
  for(let a of areas){
    if(a.kind!==2&&a.kind!==3)continue;
    const pitch=a.kind===2?(far?17:12):(far?25:19);
    const i0=Math.floor(Math.max(x,a.minX)/pitch),i1=Math.ceil(Math.min(X,a.maxX)/pitch);
    const j0=Math.floor(Math.max(z,a.minZ)/pitch),j1=Math.ceil(Math.min(Z,a.maxZ)/pitch);
    for(let i=i0;i<i1;i++)for(let j=j0;j<j1;j++){
      const seed=hash(i,j),r=rng(seed),u=(i+r())*pitch,v=(j+r())*pitch;
      if(!within(u,v)||inCentre(u,v)||!inside(u,v,a.rings)||seen.has(seed))continue;
      if(w.blocked(u,v,1.461))continue;
      const road=w.nearestRoad(u,v,{maxKind:11,limit:8});
      if(road&&road.dist<road.road.width*.5+1.052)continue;
      seen.add(seed);
      r();put(u,v,.98+r()*.85);
    }
  }
  return list;
}

function treeModel(far=false){
  const b=new Batch();
  if(far){
    const c=[[4.19,4.92,0],[0,4.49,4.12],[-4.25,4.52,0],[0,5.04,-4.32]];
    for(let i=0;i<4;i++){
      const p=c[i],q=c[(i+1)%4];
      b.tri([0,.31,0],p,q,0x939d8c);
      b.tri([.57,9.21,.46],q,p,0xf5f2ea);
    }
    return b.build();
  }
  const white=0xffffff,stem=0x6a654c;
  for(let j=0;j<2;j++)b.in(0,0,0,j*Math.PI*.5,()=>{
    b.tri([-.236,-.641,0],[.236,-.641,0],[0,4.421,0],stem);
  });
  const point=(i,r,h,angle)=>[Math.cos(i*TAU/5+angle)*r,h,Math.sin(i*TAU/5+angle)*r];
  for(let i=0;i<5;i++){
    const p=point(i,2.673,4.544+i%2*.149,.2),q=point(i+1,2.673,4.544+(i+1)%5%2*.149,.2);
    const a=point(i,1.894,6.617+i%2*.376,.541),d=point(i+1,1.894,6.617+(i+1)%5%2*.376,.541);
    b.tri([0,2.14,0],p,q,0x899281);
    b.face(p,a,d,q,[0xbfc4b4,white,white,0xc3c8bf]);
    b.tri(a,[.331,7.659,.047],d,white);
  }
  return b.build();
}

function treeMaterial(uniforms){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.customProgramCacheKey=()=>'aerial-tree-v1';
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    const shared='varying vec3 vWorldPos;\n';
    shader.vertexShader=shared+'uniform vec4 airRange;uniform float airBlend;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',[
        '#include <begin_vertex>',
        'float d=distance(airRange.xy,instanceMatrix[3].xz);',
        'float visibility=smoothstep(airRange.z-15.,airRange.z+8.,d)*(1.-smoothstep(airRange.w*.768,airRange.w,d));',
        'transformed*=visibility*airBlend;',
        'vWorldPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;'
      ].join('\n'));
    shader.fragmentShader=patchAtmosphere(shader.fragmentShader,shared);
  };
  return mat;
}

function vegetation(list,geometry,material){
  const m=new T.InstancedMesh(geometry,material,list.length);
  const a=new T.Object3D(),color=new T.Color(),tones=[0x476637,0x61843d,0x769843,0x506f39,0x718639,0x4d7136];
  for(let j=0;j<list.length;j++){
    const {x,y,z,scale:k,pine}=list[j],seed=hash(x*33,z*139);
    a.position.set(x,y-.222,z);
    a.scale.set(k*(pine?.581:1.074),k*(pine?1.31:1),k*(pine?.582:1.077));
    a.rotation.y=seed*.015;
    a.updateMatrix();
    m.setMatrixAt(j,a.matrix);
    m.setColorAt(j,color.set(pine?0x385936:tones[seed%tones.length]));
  }
  m.computeBoundingSphere();
  m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false;
  return m;
}

const palette=['#c6baaa',null,'#537039','#74954b','#8fa15e','#b1aca6','#858990','#619055','#56833d'];
const form=(g,p)=>{
  g.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
};
const fill=(g,rings)=>{
  g.beginPath();
  for(const p of rings){form(g,p);g.closePath()}
  g.fill('evenodd');
};
function roads(g,ways){
  const line=(r,w,c)=>{
    g.beginPath();form(g,r.p);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  g.lineCap='round';g.lineJoin='round';
  for(let r of ways){
    if(r.kind<5)line(r,r.width+(r.kind<2?4.252:3.214),'#c6beb0');
    else if(r.kind>=5&&r.kind<=9)line(r,Math.max(1.981,r.width),r.kind===7?'#c08873':'#d8cebb');
  }
  for(let r of ways){
    const w=r.width;
    if(r.kind===12)line(r,w,'#6d7172');
    else if(r.kind===11){
      line(r,w+1,'#7c7771');line(r,1.402,'#b3afa7');
    }else if(r.kind<5){
      line(r,w,r.kind===4?'#838087':r.kind===0?'#555963':'#666771');
    }
  }
  for(let r of ways)if(r.kind<=2&&r.lanes>1){
    g.setLineDash([3.62,5.61]);line(r,.463,'#cdc7b7');
  }
  g.setLineDash([]);
}

function pitch(g,field){
  g.save();g.translate(field.x,field.z);g.rotate(field.a);
  g.fillStyle='#618945';g.fillRect(-48,-65,96,130);
  if(field===MAIO){
    g.beginPath();g.roundRect(-41.69,-88.3,83.38,176.6,41.69);
    g.strokeStyle='#915340';g.lineWidth=10.4;g.stroke();
  }
  g.fillStyle='#688f49';
  for(let i=0;i<8;i++)g.fillRect(-34,-52.5+i*13.125,68,6.56);
  g.lineWidth=.541;g.strokeStyle='#ede8d9';g.strokeRect(-34,-52.5,68,105);
  g.beginPath();g.arc(0,0,9.15,0,TAU);g.moveTo(-34,0);g.lineTo(34,0);g.stroke();
  for(let s of [-1,1]){
    g.strokeRect(-20.15,52.5*s,40.3,-16.5*s);
    g.strokeRect(-9.15,52.5*s,18.3,-5.5*s);
  }
  g.restore();
}

function formOffset(g,p,ox,oz){
  g.moveTo(p[0]+ox,p[1]+oz);
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i]+ox,p[i+1]+oz);
}

function* landscapeInkSteps(w,x,z,n,areas,list,water,over){
  const can=document.createElement('canvas'),s=n/SPAN;
  const margin=2;can.width=can.height=n+margin*2;
  const g=can.getContext('2d',{alpha:true});
  g.fillStyle='#80975d';g.fillRect(0,0,can.width,can.height);
  g.setTransform(s,0,0,s,-x*s+margin,-z*s+margin);
  g.fillStyle='#8c9f5d';
  g.beginPath();g.ellipse(145,-43,1856,1626,-.18,0,TAU);g.fill();
  g.fillStyle='#b9b1a3';g.fillRect(-458,-324,1033,667);
  for(const kind of [5,4,2,3,7,0,6,8]){
    g.fillStyle=palette[kind];
    for(const a of areas)if(a.kind===kind)fill(g,a.rings);
  }
  if(over?.())yield;
  const midX=x+SPAN*.5,midZ=z+SPAN*.5,marginW=SPAN*.5+17;
  const ways=new Set();
  for(const {road} of w.segments.query(midX,midZ,marginW)){
    if(road.kind!==10&&!road.underground)ways.add(road);
  }
  if(water.length){
    g.globalCompositeOperation='destination-out';
    for(let a of water)fill(g,a.rings);
    // Hydrology is clipped at 96 m cell boundaries. Erase the residual
    // antialias fringe only on those shared edges, never on a riverbank.
    g.beginPath();
    for(const a of water)for(const ring of a.rings){
      for(let i=0,k=ring.length-2;i<ring.length;k=i,i+=2){
        const x=ring[k],z=ring[k+1],u=ring[i],v=ring[i+1];
        if((x===u&&Math.abs(x/TILE-Math.round(x/TILE))<1e-6)||
           (z===v&&Math.abs(z/TILE-Math.round(z/TILE))<1e-6)){
          g.moveTo(x,z);g.lineTo(u,v);
        }
      }
    }
    g.lineWidth=1.55/s;g.strokeStyle='#000';g.stroke();
    g.globalCompositeOperation='source-over';
  }
  roads(g,ways);
  for(const field of [MUNICIPAL,MAIO])if(Math.abs(midX-field.x)<308&&Math.abs(midZ-field.z)<308)pitch(g,field);
  if(over?.())yield;
  // Broad contact shade and a small projected footprint keep roofs rooted to
  // the terrain, even beyond the game's moving shadow camera.
  g.globalCompositeOperation='source-atop';
  const buildings=w.buildings.query(midX,midZ,marginW);
  g.fillStyle='rgba(53,45,49,.215)';
  const chunk=96;
  for(let i=0;i<buildings.length;i+=chunk){
    const end=Math.min(buildings.length,i+chunk);
    g.beginPath();
    for(let j=i;j<end;j++){
      const b=buildings[j];
      if(b.type===7||b.height<1.53)continue;
      const d=Math.min(11.25,b.height*.524),ox=d*.68,oz=-d*.744;
      for(const p of b.rings){formOffset(g,p,ox,oz);g.closePath();}
    }
    g.fill('evenodd');
    if(end<buildings.length&&over?.())yield;
  }
  if(over?.())yield;
  g.beginPath();
  for(const b of buildings)for(const p of b.rings){form(g,p);g.closePath()}
  g.strokeStyle='rgba(40,35,34,.146)';g.lineWidth=2.534;g.stroke();
  g.beginPath();
  for(let {x,z,scale} of list){
    g.moveTo(x+3.4*scale,z-1.42*scale);g.arc(x+.96*scale,z-1.42*scale,2.44*scale,0,TAU);
  }
  g.fillStyle='rgba(34,54,24,.29)';g.fill();
  const tex=new T.CanvasTexture(can);
  tex.colorSpace=T.SRGBColorSpace;
  tex.repeat.setScalar(n/can.width);
  tex.offset.setScalar(margin/can.width);
  return tex;
}

function relief(w,x,z,far){
  const n=far?16:32,geometry=new T.PlaneGeometry(SPAN,SPAN,n,n).rotateX(-Math.PI*.5);
  const pos=geometry.getAttribute('position'),colors=new Uint8Array(pos.count*3);
  for(let i=0;i<pos.count;i++){
    const u=x+SPAN*.5+pos.getX(i),v=z+SPAN*.5+pos.getZ(i),h=w.height(u,v);
    pos.setXYZ(i,u,h-.136,v);
    const base=198+hash(u,v)%55;
    colors.set([base,base,base],i*3);
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3,true));
  geometry.computeVertexNormals();
  return geometry;
}

function aerialMaterial(tex,uniforms){
  const mat=new T.MeshLambertMaterial({map:tex,vertexColors:true});
  mat.customProgramCacheKey=()=>'aerial-ground-v1';
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    const shared='varying vec2 worldXZ;varying float districtMix;varying vec3 vWorldPos;\n';
    shader.vertexShader=shared+'uniform vec4 airRange;uniform float airBlend;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',[
        '#include <begin_vertex>',
        'worldXZ=position.xz;',
        'districtMix=(1.-smoothstep(airRange.w*.674,airRange.w,distance(worldXZ,airRange.xy)))*airBlend;',
        'transformed.y-=2.689*(1.-districtMix);',
        'vWorldPos=transformed;'
      ].join('\n'));
    shader.fragmentShader=patchAtmosphere(shader.fragmentShader
      .replace('#include <map_fragment>',[
        'vec2 tile=coverageUV(worldXZ);',
        'if(texture2D(streetCover,tile).r>.8||districtMix<.016)discard;',
        '#include <map_fragment>',
        'if(diffuseColor.a<.51)discard;',
        'vec3 remote=texture2D(valley,vec2(.5)+worldXZ*vec2(1.,-1.)/18432.).rgb;',
        'diffuseColor.rgb=mix(remote,diffuseColor.rgb,districtMix);'
      ].join('\n')),coverageGLSL+shared+'uniform sampler2D streetCover;uniform sampler2D valley;\n');
  };
  return mat;
}

function waterBody(w,bodies,material){
  const xyz=[],kind=[],index=[];
  for(const a of bodies){
    const points=[],holes=[];
    for(const ring of a.rings){
      if(points.length)holes.push(points.length*.5);
      points.push(...ring);
    }
    const offset=xyz.length/3,triangles=earcut(points,holes);
    for(let i=0;i<points.length;i+=2){
      const x=points[i],z=points[i+1];
      xyz.push(x,w.hydro.level(a,x,z),z);kind.push(a.kind);
    }
    for(const i of triangles)index.push(i+offset);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('body',new T.Uint8BufferAttribute(kind,1));
  g.setIndex(index);
  if(!material.isShaderMaterial)g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);
  mesh.layers.set(2);
  mesh.matrixAutoUpdate=false;mesh.matrixWorldAutoUpdate=false;
  return mesh;
}
// Reuse the game's animated water program, right down to the shared wave
// texture and sunlight. The street version fades to haze after a few hundred
// metres. Beyond the street cells, transition to the current valley haze.
function surfaceMaterial(uniforms,water){
  if(!water)return new T.MeshLambertMaterial({color:0x317989,side:T.DoubleSide});
  const fog='mix(.0000017,skyFog*skyFog,smoothstep(edge,edge+573.,range))';
  const fragment=water.fragmentShader
    .replace('void main(){',[
      'void main(){',
      'if(texture2D(streetCover,coverageUV(vWorld.xz)).r>.4)discard;',
      'float range=distance(airRange.xy,vWorld.xz);',
      'float edge=max(284.,airRange.z*1.6+65.);'
    ].join('\n'))
    .replace('depth*depth*.0000017','depth*depth*'+fog);
  const mat=new T.ShaderMaterial({
    uniforms:{...water.uniforms,streetCover:uniforms.streetCover,airRange:uniforms.airRange,skyFog:{value:.000255}},
    vertexShader:water.vertexShader,
    fragmentShader:coverageGLSL+'uniform sampler2D streetCover;uniform vec4 airRange;uniform float skyFog;\n'+fragment,
    side:T.DoubleSide,toneMapped:true
  });
  mat.onBeforeRender=(renderer,scene)=>{mat.uniforms.skyFog.value=scene.fog?.density??.000255};
  return mat;
}

// Neighbouring districts use the normal roof builder, retaining courtyards
// and irregular façades. Farther away only the instanced blocks remain.
// UV.x stores which streamed tile owns the footprint. Its edges can cross
// several district boundaries, so sampling at each vertex would tear it.
function* roofscapeSteps(w,i,j,material,over){
  const b=new Batch(),fronts=[];
  const x=(i+.5)*SPAN,z=(j+.5)*SPAN;
  let checked=0;
  for(let h of w.buildings.query(x,z,SPAN*.5)){
    if(h.special||Math.floor(h.x/SPAN)!==i||Math.floor(h.z/SPAN)!==j)continue;
    const owner=coverageIndex(Math.floor(h.x/TILE),Math.floor(h.z/TILE));
    const a=b.tex.length;
    // Dispatch exactly like the street tiles: block/landmark exterior models
    // and warehouses keep their own roof shapes and colours at district LOD.
    if(h.exteriorModel)h.exteriorModel(b,w,h,3,true,false,house);
    else if(h.store)warehouse(b,w,h,3,true);
    else house(b,w,h,3,true,false);
    if(!h.store&&!h.exteriorModel&&b.tex.length>a)fronts.push({h,start:a*2,end:b.tex.length*2,key:cellKey(Math.floor(h.x/TILE),Math.floor(h.z/TILE))});
    for(let k=a;k<b.tex.length;k++){
      b.uv[k*2]=owner;
      b.uv[k*2+1]=(b.p[k*3+1]-h.ground)*h.floors/Math.max(1.48,h.height);
      if((h.type===3||h.type===4)&&h.floors<2)b.uv[k*2+1]=0;
    }
    if(++checked>=12&&over()){checked=0;yield;}
  }
  if(!b.index.length)return null;
  if(over())yield;
  const g=b.build();
  g.setAttribute('color',new T.Uint8BufferAttribute(Uint8Array.from(b.c,x=>Math.round(x*255)),3,true));
  const mesh=new T.Mesh(g,material);
  mesh.userData.fronts=fronts;
  mesh.matrixAutoUpdate=false;mesh.matrixWorldAutoUpdate=false;
  return mesh;
}
// In compact mode City also simplifies individual houses more than 120 m
// from the position at which their tile was built. A negative owner flags
// one such blank façade. Full balconies, shopfronts and roofs stay untouched.
function compactWindows(mesh,tiles,compact){
  const uv=mesh.geometry.attributes.uv;
  let changed=false;
  for(const {h,start,end,key} of mesh.userData.fronts){
    const t=compact&&tiles?.get(key)?.userData;
    const bare=!!t&&t.lod<3&&Math.hypot(
      Math.max(0,h.minX-t.cx,t.cx-h.maxX),Math.max(0,h.minZ-t.cz,t.cz-h.maxZ)
    )>=120;
    if((uv.array[start]<0)===bare)continue;
    for(let i=start;i<end;i+=2)uv.array[i]*=-1;
    changed=true;
  }
  if(changed)uv.needsUpdate=true;
}
function facadeMaterial(uniforms){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-.31,polygonOffsetUnits:-1});
  mat.customProgramCacheKey=()=>'aerial-facade-v1';
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    const varyings='varying vec3 vHouse;varying vec2 vMetric;varying vec3 vWorldPos;\n';
    shader.vertexShader=coverageGLSL+varyings+'attribute float surface;uniform sampler2D streetCover;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',[
        '#include <begin_vertex>',
        'float cover=texture2D(streetCover,coverageUV(abs(uv.x))).r;',
        'float facade=abs(normal.y)<.012?1.:0.;',
        'vHouse=vec3(facade,surface,uv.y);',
        'vMetric=vec2(dot(position.xz,vec2(-normal.z,normal.x)),uv.y);',
        'vWorldPos=transformed;',
        'if(cover<.1||(cover>.65&&uv.x>=0.)||(cover>.40&&facade<.5))transformed.y-=1000.;'
      ].join('\n'));
    shader.fragmentShader=patchAtmosphere(shader.fragmentShader
      .replace('#include <color_fragment>',[
        '#include <color_fragment>',
        'if(vHouse.x>.5){',
          'vec2 grid=vec2(vMetric.x*.336,vMetric.y);',
          'vec2 d=abs(fract(grid)-.5);',
          'vec2 aa=clamp(fwidth(grid)*.6,.035,.23);',
          'vec2 pane=1.-smoothstep(vec2(.224,.247)-aa,vec2(.224,.247)+aa,d);',
          'vec2 frameOuter=1.-smoothstep(vec2(.298,.322)-aa,vec2(.298,.322)+aa,d);',
          'float floorMask=smoothstep(.03,.213,vHouse.z);',
          'float window=pane.x*pane.y*floorMask;',
          'float surround=max(0.,frameOuter.x*frameOuter.y-pane.x*pane.y)*floorMask;',
          'float mullion=(1.-smoothstep(.022,.022+aa.x,d.x))*window;',
          'float stringCourse=(1.-smoothstep(.035,.035+aa.y,abs(fract(grid.y+.5)-.5)))*floorMask;',
          'float glass=max(0.,window-mullion*.85);',
          'float light=fract(dot(floor(grid),vec2(.427,.395)));',
          'diffuseColor.rgb*=mix(1.,1.12,surround);',
          'diffuseColor.rgb*=1.-stringCourse*.09;',
          'diffuseColor.rgb*=1.-glass*(.63+.214*light);',
          'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.84,.76),mullion*.42);',
          'diffuseColor.rgb*=.72+.28*smoothstep(-.45,1.9,vHouse.z);',
          '#if NUM_DIR_LIGHTS > 0',
          'float night=1.-smoothstep(.15,1.34,directionalLights[0].color.r);',
          'vec3 winDayCol=mix(vec3(.14,.26,.42),vec3(.88,.48,.24),amber);',
          'totalEmissiveRadiance+=winDayCol*glass*(1.-night)*.65;',
          'vec3 winTone=mix(vec3(.88,.45,.14),vec3(1.12,.72,.30),fract(light*5.3));',
          'totalEmissiveRadiance+=winTone*glass*night*step(.692,light)*.85;',
          '#endif',
        '}else if(vHouse.y>2.5&&vHouse.y<3.5){',
          'float tileFade=1.-smoothstep(.15,.75,length(fwidth(vWorldPos.xz)));',
          'float tileRipple=sin(vWorldPos.x*6.4+vWorldPos.z*6.4)*.5+.5;',
          'diffuseColor.rgb*=vec3(.499,.453,.464)*(1.+.05*(tileRipple-.5)*tileFade);',
        '}'
      ].join('\n')),varyings);
  };
  return mat;
}

// Run a landmark's own builder through a coarser set of primitives. The
// distant silhouette then has the same transepts, domes, rooflines and
// orientation as the walkable site, without the railings, seats and trim.
const len2=(u,v)=>(u[0]-v[0])**2+(u[1]-v[1])**2+(u[2]-v[2])**2;
class Silhouette extends Batch {
  constructor(site){
    super();this.trim=site.r>1000||site.r>=384&&site.r<480&&inCentre(site.x,site.z);
  }
  box(x,y,z,w,h,d,c,t,r){
    if(w*h+h*d+w*d>(this.trim?6.6:23.5)&&(h>.3||Math.min(w,d)>1.1))super.box(x,y,z,w,h,d,c,t,r);
  }
  ell(x,y,z,w,h,d,c,n,r,t){
    if(w*h+h*d+w*d>35.67)super.ell(x,y,z,w,h,d,c,6,4,t);
  }
  cyl(x,y,z,rt,rb,h,c,n,t,a,r,cap){
    const R=Math.max(rt,rb);
    if(R*(R+h)>(this.trim?2.16:8.69))super.cyl(x,y,z,rt,rb,h,c,Math.min(n||10,8),t,a,r,cap);
  }
  panel(x,y,z,w,h,c,t,u,v,ox,oy){
    if(w*h>(this.trim?1.24:9.51)&&(!t||t<46))super.panel(x,y,z,w,h,c,t,u,v,ox,oy);
  }
  beam(a,b,w,d,c,t){
    if(Math.max(w,d)>(this.trim?.4:.71)&&len2(a,b)>(this.trim?20:100))super.beam(a,b,w,d,c,t);
  }
  moulding(){}
  arc(){}
  poly(p,z,d,c,t){
    if(p.length<3)return;
    const xs=p.map(v=>v[0]);
    if(Math.max(...xs)-Math.min(...xs)>(this.trim?2.75:6.27))super.poly(p,z,d,c,t);
  }
  face(a,b,c,d,col,tex,uv){
    if(len2(a,b)*len2(b,c)<(this.trim?.53:8.5)&&len2(a,c)<(this.trim?5:24))return;
    super.face(a,b,c,d,col,tex,uv);
  }
}
function landmark(w,site,material){
  const b=new Silhouette(site);
  site.fn(b,w);
  if(!b.index.length)return null;
  const g=b.build();
  const colors=Uint8Array.from(b.c,v=>Math.round(v*255));
  g.setAttribute('color',new T.BufferAttribute(colors,3,true));
  const m=new T.Mesh(g,material);
  m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false;
  return m;
}

// The same surveyed and generated lamps used by Scenery. Two additive
// sprites per fitting give its lit core and the pool of light below it in
// one draw call. Depth testing hides a street behind its own buildings.
function streetLights(w,uniforms){
  const pos=[],kind=[];
  const place=(p,classic)=>{
    const y=w.height(p.x,p.z),k=classic?1:(.26+(hash(p.x,p.z)%14)*.041);
    const h=classic?4.25:p.ref?.id==='circular'?9.137:7.52;
    const dx=classic||p.a==null?0:-Math.sin(p.a)*2.06,dz=classic||p.a==null?0:Math.cos(p.a)*2.06;
    pos.push(p.x+dx,y+h,p.z+dz,p.x+dx,y+.68,p.z+dz);
    kind.push(k,-k);
  };
  for(const rows of w.points.cells.values())for(const p of rows){
    if(p.kind===2)place(p,inCentre(p.x,p.z));
  }
  for(const rows of w.furniture?.cells.values()||[])for(const p of rows){
    if(p.kind==='lamp'||p.kind==='classic')place(p,p.kind==='classic');
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('lamp',new T.Float32BufferAttribute(kind,1));
  const size=new T.Vector2();
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{...uniforms,screen:{value:size}},
    vertexShader:[
      'attribute float lamp;uniform vec2 screen;',
      'uniform float daylight;uniform float airBlend;uniform vec4 airRange;',
      'varying float strength;varying float kind;',
      'void main(){',
      '  vec4 v=modelViewMatrix*vec4(position,1.);',
      '  float px=.5*screen.y*projectionMatrix[1][1]/max(28.,-v.z);',
      '  float dist=length(v.xyz);kind=lamp;',
      '  float gain=airBlend*(1.-smoothstep(.20,.93,daylight));',
      '  strength=gain*smoothstep(23.,68.,dist)*(1.-smoothstep(731.,airRange.w*1.72,dist));',
      '  gl_Position=projectionMatrix*v;',
      '  gl_PointSize=lamp>0.?clamp(10.4*px+3.,4.,53.):clamp(19.2*px,3.,69.);',
      '}'
    ].join('\n'),
    fragmentShader:[
      'varying float strength;varying float kind;',
      'void main(){',
      '  vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);',
      '  vec3 tone=mix(vec3(.87,.86,.81),vec3(1.,.51,.205),abs(kind));',
      '  float pulse=kind>0.?exp(-113.*d)*.98+exp(-7.3*d)*.269:exp(-3.64*d)*.134;',
      '  gl_FragColor=vec4(tone,pulse*strength);',
      '}'
    ].join('\n')
  });
  const points=new T.Points(geo,mat);
  points.onBeforeRender=r=>r.getDrawingBufferSize(size);
  return points;
}

export class Aerial {
  constructor(scene,w,coverage,valley){
    this.scene=scene;this.w=w;
    this.valley=valley;
    this.tiles=new Map();
    this.features=new Map();
    this.sites=w.flightSites||[];
    this.monumentMaterial=w.flightScenery?.mat?.main||new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    this.pending=[];
    const lights=w.flightScenery?.mat?.uniforms;
    this.uniforms={
      daylight:lights?.daylight||{value:1},amber:lights?.amber||{value:0},
      gameTime:lights?.gameTime||{value:0},outdoor:lights?.outdoor||{value:1},
      sunDirection:lights?.sunDirection||{value:new T.Vector3(-0.6,0.64,0.4)},
      valley:{value:valley},streetCover:{value:coverage},
      airRange:{value:new T.Vector4()},airBlend:{value:0}
    };
    this.changed=false;
    this.facadeMaterial=facadeMaterial(this.uniforms);
    this.treeModel=treeModel();
    this.crowns=treeModel(true);
    this.treeMaterial=treeMaterial(this.uniforms);
    this.waterMaterial=null;
  }
  // Dummy meshes using the aerial ground, roofscape, tree and water shaders so
  // startup shader warmup compiles them before takeoff instead of stalling in flight.
  warmupMeshes(dummy){
    const tex=new T.DataTexture(new Uint8Array([128,128,128,255]),1,1);
    tex.needsUpdate=true;
    const groundMat=aerialMaterial(tex,this.uniforms);
    const ground=new T.Mesh(dummy,groundMat);
    const facade=new T.Mesh(dummy,this.facadeMaterial);
    const tree=new T.InstancedMesh(dummy,this.treeMaterial,1);
    tree.setMatrixAt(0,new T.Matrix4());
    const meshes=[ground,facade,tree];
    let waterGeo=null;
    if(this.valley){
      this.waterMaterial??=surfaceMaterial(this.uniforms,this.w.flightScenery?.mat?.water);
      if(this.waterMaterial){
        waterGeo=new T.BufferGeometry();
        waterGeo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));
        waterGeo.setAttribute('body',new T.Uint8BufferAttribute([0,0,0],1));
        waterGeo.setIndex([0,1,2]);
        if(!this.waterMaterial.isShaderMaterial)waterGeo.computeVertexNormals();
        meshes.push(new T.Mesh(waterGeo,this.waterMaterial));
      }
    }
    return {
      meshes,
      dispose(){
        tree.dispose();
        groundMat.dispose();
        tex.dispose();
        waterGeo?.dispose();
      }
    };
  }
  request(x,z,low,compact,agl,view){
    const mid=compact?841:low?978:1560,farRange=compact?1564:low?1660:3200;
    // A small ring of the same districts backs the far ends of avenues
    // and descending hills. On takeoff it expands instead of popping in.
    const altitude=Math.max(agl,view?this.w.height(x,z)-24:0);
    const rise=view?smoothstep(9,77,altitude):1;
    const nearby=compact?382:low?480:1040;
    const range=nearby+(farRange-nearby)*rise;
    const overview=!view||rise>.085;
    this.flying=agl>7;
    this.quality=compact?0:low?1:2;
    this.roofRange=compact?548:low?588:1080;
    this.uniforms.airBlend.value=view?1:smoothstep(8,38,agl);
    this.uniforms.airRange.value.set(x,z,compact?81:low?145:270,range);
    const keep=new Set(),pending=[],features=new Set();
    this.changed=true;
    if(this.lamps&&agl<=7){
      this.lamps.removeFromParent();this.lamps.geometry.dispose();this.lamps.material.dispose();this.lamps=null;
    }
    if(this.valley&&(agl>7||view)){
      this.waterMaterial??=surfaceMaterial(this.uniforms,this.w.flightScenery?.mat?.water);
      const tx=Math.floor(x/SPAN),tz=Math.floor(z/SPAN);
      const n=Math.ceil(range/SPAN);
      for(let i=tx-n;i<=tx+n;i++)for(let j=tz-n;j<=tz+n;j++){
        const dx=Math.abs((i+.5)*SPAN-x),dz=Math.abs((j+.5)*SPAN-z);
        if(Math.hypot(Math.max(0,dx-SPAN*.5),Math.max(0,dz-SPAN*.5))>range)continue;
        const id=cellKey(i,j);
        keep.add(id);
        const d=dx*dx+dz*dz,old=this.tiles.get(id);
        const X=(i+.5)*SPAN,Z=(j+.5)*SPAN;
        const seen=!view||view.sees(X,this.w.height(X,Z),Z,SPAN*.731);
        const ahead=view?view.reach(X,Z):Math.sqrt(d);
        const score=(ahead*ahead*.57+d*.43)*(seen?1:1.75);
        const precise=overview&&d<(old?.precise?521:417)**2;
        // A district can be ready slightly before its first 96 m cell
        // changes detail. Adjacent blocks then switch one at a time.
        const nx=Math.max(0,dx-(SPAN-TILE)/2),nz=Math.max(0,dz-(SPAN-TILE)/2);
        const detailed=overview&&nx*nx+nz*nz<(this.roofRange+(old?.detailed?83:20))**2;
        const far=d>(mid+(old&&!old.far?130:0))**2;
        if(!old||old.precise!==precise||old.far!==far||old.quality!==this.quality)pending.push({i,j,d:score,id,precise,far});
        if(detailed!==!!old?.detailed)pending.push({i,j,d:score+81441,id,roofs:true,detailed});
      }
      const minR=this.flying&&overview?175:(view?237:260);
      for(const site of this.sites){
        if(site.indoor||site.r<minR)continue;
        const d=(x-site.x)**2+(z-site.z)**2;
        const present=this.features.has(site);
        if(!overview&&!present&&site.active&&Math.sqrt(d)<(compact?82:site.r-51))continue;
        const extent=(overview?mid+Math.max(457,site.r*1.21):nearby)+(present?104:0);
        if(d>extent**2)continue;
        features.add(site);
        if(!present){
          const seen=!view||view.sees(site.x,this.w.height(site.x,site.z)+10,site.z,Math.min(126,site.r*.255));
          pending.push({site,d:d*(seen?.615:1.38)+123481});
        }
      }
    }
    for(const [site,m] of this.features)if(!features.has(site)){
      if(m){m.removeFromParent();m.geometry.dispose()}
      this.features.delete(site);
    }
    for(const [id,t] of this.tiles)if(!keep.has(id)){
      t.ground.removeFromParent();
      t.ground.geometry.dispose();t.ground.material.map.dispose();t.ground.material.dispose();
      if(t.water){t.water.removeFromParent();t.water.geometry.dispose()}
      if(t.roofs){t.roofs.removeFromParent();t.roofs.geometry.dispose();this.changed=true}
      if(t.forest){t.forest.removeFromParent();t.forest.dispose()}
      this.tiles.delete(id);
    }
    this.res=compact?184:low?200:256;
    this.coarse=compact?99:low?112:144;
    this.fine=compact?448:low?480:512;
    this.pending=pending.sort((a,b)=>b.d-a.d);
    if(this._activeJob&&this._activeJob.id!==undefined&&!keep.has(this._activeJob.id))this._activeJob=null;
  }
  mark(data,tiles){
    for(const [i,site] of this.sites.entries()){
      const proxy=this.features.get(site);
      if(proxy)proxy.visible=!!proxy.userData.changing||!site.mesh?.visible;
      if(proxy||site.mesh?.visible)data[i]=255;
    }
    for(const {i,j,roofs} of this.tiles.values())if(roofs){
      if(this.quality===0||this.prevQuality===0)compactWindows(roofs,tiles,this.quality===0);
      const center=this.uniforms.airRange.value;
      let active=0;
      for(let u=0;u<4;u++)for(let v=0;v<4;v++){
        const bit=1<<(4*u+v),x=i*4+u,z=j*4+v;
        const r=this.roofRange+(roofs.userData.active&bit?44:0);
        if(((x+.5)*TILE-center.x)**2+((z+.5)*TILE-center.y)**2>r*r)continue;
        data[coverageIndex(x,z)]=46;active|=bit;
      }
      roofs.userData.active=active;
    }
    this.prevQuality=this.quality;
    this.changed=false;
  }
  *buildTileSteps(item,over){
    const {i,j,id,precise,roofs,detailed,site,far}=item;
    if(site){
      const proxy=landmark(this.w,site,this.monumentMaterial);
      this.features.set(site,proxy);
      if(proxy)this.scene.add(proxy);
      this.changed=true;
      return;
    }
    const old=this.tiles.get(id);
    if(roofs){
      if(!old)return;
      const mesh=detailed?(yield* roofscapeSteps(this.w,i,j,this.facadeMaterial,over)):null;
      const cur=this.tiles.get(id);
      if(!cur){if(mesh)mesh.geometry.dispose();return;}
      cur.detailed=detailed;
      if(cur.roofs){cur.roofs.removeFromParent();cur.roofs.geometry.dispose()}
      cur.roofs=mesh;
      if(cur.roofs)this.scene.add(cur.roofs);
      this.changed=true;
      return;
    }
    const x=i*SPAN,z=j*SPAN,w=this.w,water=[];
    const areas=w.areas.query(x+SPAN*.5,z+SPAN*.5,SPAN*.5+14);
    for(let u=0;u<4;u++)for(let v=0;v<4;v++){
      const parts=w.hydro.cell(i*4+u,j*4+v);
      if(parts)water.push(...parts);
    }
    const list=trees(w,x,z,areas,far);
    if(over())yield;
    const texture=yield* landscapeInkSteps(w,x,z,precise?this.fine:far?this.coarse:this.res,areas,list,water,over);
    if(over())yield;
    const cur=this.tiles.get(id);
    if(cur){
      cur.ground.material.map.dispose();cur.ground.material.map=texture;cur.precise=precise;cur.quality=this.quality;
      if(cur.far===far)return;
      cur.ground.geometry.dispose();cur.ground.geometry=relief(w,x,z,far);
      if(cur.forest){cur.forest.removeFromParent();cur.forest.dispose();cur.forest=null}
    }
    const t=cur||{ground:new T.Mesh(relief(w,x,z,far),aerialMaterial(texture,this.uniforms)),precise,i,j};
    t.far=far;t.quality=this.quality;
    if(!cur){t.ground.matrixAutoUpdate=false;t.ground.matrixWorldAutoUpdate=false;this.scene.add(t.ground)}
    if(list.length){
      t.forest=vegetation(list,far?this.crowns:this.treeModel,this.treeMaterial);
      this.scene.add(t.forest);
    }
    if(!cur&&water.length){
      t.water=waterBody(w,water,this.waterMaterial);this.scene.add(t.water);
    }
    this.tiles.set(id,t);
  }
  stream(deadline=0){
    if(this.flying&&this.uniforms.airBlend.value>.01&&this.uniforms.daylight.value<.93){
      if(!this.lamps){
        this.lamps=streetLights(this.w,this.uniforms);
        this.scene.add(this.lamps);return;
      }
      this.lamps.visible=true;
    }else if(this.lamps)this.lamps.visible=false;
    this._deadline=deadline;
    if(!this._activeJob){
      if(!this.pending.length)return;
      const item=this.pending.pop();
      const over=()=>this._deadline>0&&performance.now()>=this._deadline;
      this._activeJob={id:item.id,steps:this.buildTileSteps(item,over)};
    }
    if(!deadline){
      while(!this._activeJob.steps.next().done){}
      this._activeJob=null;
      return;
    }
    if(this._activeJob.steps.next().done)this._activeJob=null;
  }
}

