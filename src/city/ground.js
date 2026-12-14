import {drawParking} from '../scenery/parking.js';
import {byTracks} from '../world/sites/incline.js';
import {MUNICIPAL,MAIO} from '../world/sites/pitches.js';
import {minhoCut,nearMinho} from '../world/sites/minhocenter.js';
import * as T from 'three';
import {TILE,cellKey,inCentre} from '../world/spatial.js';
import {AERIAL_FOG_GLSL,CLOUD_SHADOW_GLSL} from '../render/surfaces.js';
import {clamp,dist2,TAU,dSegment2,mix,rng,hash} from '../core/math.js';

const surfaces=[
  '#ddceba', // square
  '#62acc6', // water
  '#7b9b52', // forest
  '#9cbd62', // garden
  '#b9c877', // meadow
  '#cec7c2', // town
  '#808388', // parking
  '#7cb678', // sports
  '#6c9d47', // flowers
  '#66bed6', // fountain
];
const asphalt='#62646e';
function trace(g,p) {
  g.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
}
function fillArea(g,a,col) {
  g.beginPath();
  for(let p of a.rings){trace(g,p);g.closePath()}
  g.fillStyle=col;g.fill('evenodd');
}
function stroke(g,p,w,c,off=0) {
  if(w<=0)return;
  g.beginPath();trace(g,p);g.lineWidth=w;g.strokeStyle=c;g.stroke();
}
function point(g,x,z,r,c) {
  g.beginPath();g.arc(x,z,r,0,TAU);g.fillStyle=c;g.fill();
}
function decorate(g,cx,cz){
  // EB 2,3 André Soares: four lanes on grey asphalt, with a pair of
  // smaller courts between the oval and the covered sports hall.
  if(Math.abs(cx-634)<98&&Math.abs(cz-429)<99){
    g.save();g.translate(736.3,352.5);g.rotate(3.804);
    g.fillStyle='#959693';g.fillRect(15,-157.3,37.7,68.3);
    g.fillStyle='#858789';g.fillRect(-8.9,-156.6,22.94,58.4);
    g.strokeStyle='#e2ded1';g.lineWidth=.134;
    for(let i=0;i<5;i++){
      const r=12.1+1.14*i;
      g.beginPath();g.roundRect(33.9-r,-139.2-r,2*r,31.89+2*r,r);g.stroke();
    }
    for(const z of [-112.86,-141.82]){
      g.strokeRect(-5.27,z-13.41,14.8,26.82);
      stroke(g,[-5.27,z,9.53,z],.128,'#e2ded1');
      g.beginPath();g.arc(2.13,z,1.79,0,TAU);g.stroke();
      for(const s of [-1,1])g.strokeRect(-.29,z+s*13.41,4.84,-s*5.36);
    }
    g.restore();
  }
  // Calçada designs and contrasting granite bands on the pedestrian squares.
  if(Math.abs(cx+378)<74&&Math.abs(cz+25)<76){
    g.save();g.translate(-361.2,-26.85);g.rotate(-.148);
    g.beginPath();trace(g,[.5,-3.3,-9.6,-4.75,-23.9,-8.5,-27.65,-7.75,-27.55,9.85,-19.8,7.88,-9.5,4.55,.5,3.2]);g.closePath();
    g.fillStyle='#ded9d1';g.fill();g.clip();
    g.fillStyle='#b1a99f';g.fillRect(-28,-2.5,42,5);
    for(let s of [-1,1]){
      g.fillStyle='#696867';g.fillRect(-30,s*2.35-.13,35,.26);
      g.fillStyle='#f3efe8';g.fillRect(-30,s*2.08-.15,35,.30);
      for(let i=-1;i>-32;i-=2.96){
        const x=i,z=s*3.90;
        g.beginPath();trace(g,[x-1.42,z,x,z-1.25,x+1.42,z,x,z+1.25,x-1.42,z]);
        g.strokeStyle='#747372';g.lineWidth=.2;g.stroke();point(g,x,z,.32,'#706f6e');
      }
    }
    for(let i=-.5;i>-30;i-=4.2){
      g.fillStyle='#857f75';g.fillRect(i,-2.18,.16,4.36);
    }
    g.restore();
  }
  if(Math.abs(cx+225)<90&&Math.abs(cz-16)<82){
    g.save();g.translate(-208,11.3);g.rotate(-.333);
    g.fillStyle='#878582';g.fillRect(-85,-6,86,13);
    for(let o of [-4,0,4]){g.fillStyle='#dbccbb';g.fillRect(-85,o-(o===0?1:.32),86,o===0?2:.64)}
    g.fillStyle='#dfceba';g.fillRect(-6,-11,11,22);
    g.restore();
  }
  if(Math.abs(cx-156)<95&&Math.abs(cz+156)<120){
    g.save();g.translate(159,-155);g.rotate(-.41);
    g.fillStyle='#ebe3d5';g.fillRect(-21,-47,42,93);
    for(let i=0;i<6;i++){
      g.beginPath();g.ellipse(0,0,10.68+i*1.93,10.68+i*1.93,0,0,TAU);
      g.strokeStyle=i===0?'#aaa49d':'#867e72';g.lineWidth=i===0?1:.21;g.stroke();
    }
    g.restore();
  }
  if(Math.abs(cx+237)<95&&Math.abs(cz+123)<90){
    g.save();g.translate(-236.7,-123);g.rotate(-.15);
    g.fillStyle='#c1c6de';g.fillRect(-30,-18,62,38);
    for(let i=0;i<3;i++){g.beginPath();g.arc(0,0,6.6+i*4.5,0,TAU);g.strokeStyle='#827769';g.lineWidth=.65;g.stroke()}
    g.restore();
  }
  if(Math.abs(cx-3990)<180&&Math.abs(cz+520)<100){
    g.save();g.translate(3858,-504);g.rotate(-.148);
    g.fillStyle='#cccee4';g.fillRect(-17,-9,109,18);g.fillRect(85,-12,75,24);
    g.restore();
  }
  for(let field of [MUNICIPAL,MAIO])if(Math.abs(cx-field.x)<195&&Math.abs(cz-field.z)<195){
    g.save();g.translate(field.x,field.z);g.rotate(field.a);
    g.fillStyle='#79b453';g.fillRect(-48,-65,96,130);
    if(field===MAIO){
      g.strokeStyle='#b46150';g.lineWidth=10.4;
      g.beginPath();g.roundRect(-41.69,-88.3,83.38,176.6,41.69);g.stroke();
      g.strokeStyle='#f8caba';g.lineWidth=.12;
      for(let j=0;j<=8;j++){
        let r=36.49+j*1.299;
        g.beginPath();g.roundRect(-r,-46.61-r,2*r,93.22+2*r,r);g.stroke();
      }
    }
    g.fillStyle='#7ab05a';
    for(let i=0;i<8;i++)g.fillRect(-34,-52.5+i*13.125,68,6.56);
    g.strokeStyle='#f5f1ed';g.lineWidth=.23;g.strokeRect(-34,-52.5,68,105);g.beginPath();g.arc(0,0,9.15,0,TAU);g.stroke();
    g.fillStyle='#f5f1ed';g.fillRect(-34,0,68,.22);
    for(let sign of [-1,1]) {
      g.strokeRect(-20.15,sign*52.5,40.3,-16.5*sign);
      g.strokeRect(-9.15,sign*52.5,18.3,-5.5*sign);
      point(g,0,sign*41.5,.22,'#f5f1ed');
      g.beginPath();g.arc(0,sign*41.5,9.15,(sign<0?.645:Math.PI+.645),(sign<0?2.497:Math.PI+2.497));g.stroke();
    }
    g.restore();
  }
}
export function drawMask(w,tx,tz,res,software=false) {
  const x=tx*TILE,z=tz*TILE,h=TILE*.5,cx=x+h,cz=z+h,margin=15;
  const can=document.createElement('canvas');
  can.width=can.height=res;
  const g=can.getContext('2d',{alpha:true});
  const sc=res/TILE;
  g.setTransform(sc,0,0,sc,-x*sc,-z*sc);
  g.lineJoin='round';g.lineCap='round';
  let areas=w.areas.query(cx,cz,h+1);
  let streets=w.segments.query(cx,cz,h+margin);
  let props=w.points.query(cx,cz,h+4);
  let buildings=w.buildings.query(cx,cz,h+6);
  let center=inCentre(cx,cz);
  g.fillStyle=center?'#d7cfc2':(Math.hypot(cx,cz)<1850?'#b3c781':'#9db86a');
  g.fillRect(x-1,z-1,TILE+2,TILE+2);
  const drawOrder=[5,4,2,3,7,0,6,8,9];
  for(let k of drawOrder){
    for(let a of areas){
      if(a.kind===k)fillArea(g,a,surfaces[k]);
    }
  }
  if(Math.abs(cx+1570)<230&&Math.abs(cz+4233)<165){
    g.save();g.translate(-1574,-4234);g.rotate(-.488);
    g.fillStyle='#959493';g.fillRect(-97,-18,178,42);
    g.fillStyle='#b9b6ad';g.fillRect(-86,-4,150,13);
    g.restore();
  }
  if(Math.abs(cx+198)<80&&Math.abs(cz-411)<80){
    g.save();g.translate(-196.19,409.39);g.rotate(1.219);
    g.fillStyle='#dbd5c8';g.fillRect(-21,-1,42,19);
    g.fillStyle='#a89f90';
    for(let i=0;i<7;i++)g.fillRect(-20+i*6.666,0,.136,17.92);
    for(let i=0;i<4;i++)g.fillRect(-20,i*5.762,40,.12);
    g.restore();
  }
  if(Math.abs(cx+3958)<78&&Math.abs(cz-6843)<71){
    g.save();g.translate(-3955,6838.7);g.rotate(-2.627);g.fillStyle='#d5ccbd';g.fillRect(-10,-2,20,10);g.restore();
  }
  if(Math.abs(cx-3672)<83&&Math.abs(cz+519)<93){
    g.save();g.translate(3681,-520);g.rotate(-.1);
    g.fillStyle='#cec4ad';g.fillRect(-18,-12,28,23);g.restore();
  }
  if(Math.abs(cx-261)<106&&Math.abs(cz+261)<128){
    g.save();g.translate(263.39,-268);g.rotate(-.035);g.fillStyle='#779950';g.fillRect(-12,-47,24,82);
    g.fillStyle='#dad3bf';g.fillRect(-1.88,-37,3.76,75);
    for(let i=-3;i<3;i++)g.fillRect(-11.38,(i+.5)*12.337-2.38,22.76,2.75);
    g.restore();
  }
  if(Math.abs(cx+1549)<146&&Math.abs(cz+4115)<146){
    g.save();g.translate(-1542,-4092);g.rotate(-.487);g.fillStyle='#a8a6a2';g.fillRect(-41,-28,149,49);g.restore();
  }
  if(Math.abs(cx+788)<199&&Math.abs(cz-187)<179){
    g.save();g.translate(-755.6,123.82);g.rotate(.356);
    g.fillStyle='#cec8bc';g.fillRect(-28,-28,57,191);
    g.fillStyle='#a5a29b';g.fillRect(-22,18,42,133);
    g.restore();
  }
  if(Math.abs(cx+209)<123&&Math.abs(cz+461)<113){
    g.save();g.translate(-209.56,-437.12);g.rotate(-.302);g.fillStyle='#d5cec2';g.fillRect(-49,-74,99,84);g.restore();
  }
  if(Math.abs(cx+3310)<155&&Math.abs(cz+4875)<125){
    g.save();g.translate(-3313,-4876);g.rotate(-.406);
    g.fillStyle='#94bb60';g.beginPath();g.ellipse(0,-1.69,57.94,15.77,0,0,TAU);g.fill();g.restore();

  }
  // Rails, track runoff and decorative stone inlays use projected patterns.
  // Street decks, pavements, paths and lane markings are separate geometry.
  const roads=new Set(streets.map(e=>e.road).filter(r=>!(r.flags&6)));
  for(const r of roads){
    if(w.infra.approachRoads?.has(r))stroke(g,r.p,r.width,r.style===2?'#a69984':asphalt);
    else if(r.kind===12)stroke(g,r.p,r.width,asphalt);
    else if(r.track){stroke(g,r.p,r.width+2.638,'#967956');stroke(g,r.p,r.width+.644,'#bdbbaf')}
    else if(r.kind===11){
      stroke(g,r.p,r.width+.9,'#817971');
      g.setLineDash([.22,.5]);stroke(g,r.p,2.4,'#615043');g.setLineDash([]);
      stroke(g,r.p,1.58,'#bfc4be');stroke(g,r.p,1.28,'#665949');
    }else if(r.kind===6&&center)stroke(g,r.p,r.width,'#cec2b2');
  }
  decorate(g,cx,cz);
  drawParking(g,cx,cz);
  if(res>=192){
    // Soft contact shading around objects is baked into the surface, even on low graphics.
    for(let b of buildings){
      for(let r of b.rings){
        const p=[...r,r[0],r[1]];
        stroke(g,p,3.3,'rgba(49,33,23,0.062)');
        stroke(g,p,1.5,'rgba(30,25,26,0.084)');
        stroke(g,p,.55,'rgba(26,22,25,.15)');
      }
    }
    for(let p of props)if(p.kind<=1){
      point(g,p.x,p.z,1.28,'#26201a1e');point(g,p.x,p.z,.59,'#695137');
    }
  }
  // Cut the land open. The water surface, its height,
  // movement and reflections are all handled by the separate water mesh.
  const bodies=w.hydro.cell(tx,tz);
  if(bodies){
    g.globalCompositeOperation='destination-out';
    for(const a of bodies)fillArea(g,a,'#fff');
    g.globalCompositeOperation='source-over';
  }
  w.infra.drawCuts(g,tx,tz);
  let texture=new T.CanvasTexture(can);
  texture.generateMipmaps=true;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.anisotropy=software?1:16;
  return texture;
}
export function ground(w,mat,tx,tz,res,step=res>=512?3:6) {
  const baseX=tx*TILE,baseZ=tz*TILE;
  if(baseX>3600&&baseX<4100&&baseZ<-380&&baseZ>-740)step=1.5;
  const garage=w.minho&&baseX+TILE>1830&&baseX<2020&&baseZ+TILE>928&&baseZ<1130;
  if(garage)step=1.5;
  const n=TILE/step,geom=new T.PlaneGeometry(TILE,TILE,n,n);
  geom.rotateX(-Math.PI/2);
  const pos=geom.attributes.position;
  for(let i=0;i<pos.count;i++){
    let u=pos.getX(i)+baseX+TILE*.5,v=pos.getZ(i)+baseZ+TILE*.5;
    let y=w.height(u,v);
    if(garage&&nearMinho(u,v))y=minhoCut(u,v,y);
    // The finer street grid still meets the 6 m intermediate grid along
    // cell edges. The road builder samples these same vertices.
    if(step===3){
      let edge=y;
      if(u%TILE===0&&v%6!==0)edge=(w.height(u,v-3)+w.height(u,v+3))*.5;
      if(v%TILE===0&&u%6!==0)edge=(w.height(u-3,v)+w.height(u+3,v))*.5;
      // Preserve abrupt engineered slopes such as the hospital deck.
      if(Math.abs(y-edge)<.118)y=edge;
    }
    // Stair mesh covers the central strip.
    if(u>3850&&u<3940&&v>-535&&v<-482) {
      let x=Math.abs((u-3858)*.148+(v+504)*.989),z=(u-3858)*.989-(v+504)*.148;
      if(x<9.3&&((z>.3&&z<35.3)||(z>49&&z<70)))y-=2.3;
    }
    pos.setXYZ(i,u,y,v);
  }
  geom.computeVertexNormals();
  const mesh=new T.Mesh(geom,mat.terrain(drawMask(w,tx,tz,res,mat.software)));
  mesh.receiveShadow=true;
  mesh.userData.ownMat=true;
  mesh.matrixAutoUpdate=false;mesh.matrixWorldAutoUpdate=false;
  return mesh;
}
// A single coarsely rasterized city layer for the hills across the valley.
// The full road textures stream in only around the camera.
function valleyMap(w,software=false){
  const n=software?2048:4096,can=document.createElement('canvas');
  can.width=n;can.height=n;
  const g=can.getContext('2d',{alpha:false});
  g.fillStyle='#779455';g.fillRect(0,0,n,n);
  g.setTransform(n/18432,0,0,n/18432,n*.5,n*.5);
  g.beginPath();g.ellipse(145,-43,1856,1626,-.18,0,TAU);g.fillStyle='#b8ad96';g.fill();
  const palette=['#d7cdb5','#539eac','#526e42','#8da74d','#a9b866','#c2b49d','#969387','#73a35e','#729d54','#5197ae'];
  for(let k of [5,4,0,2,3,7,1,6]){
    g.fillStyle=palette[k];
    for(let a of w.allAreas)if(a.kind===k&&a.maxX-a.minX+a.maxZ-a.minZ>28){
      g.beginPath();for(let p of a.rings){trace(g,p);g.closePath()}g.fill('evenodd');
    }
  }
  g.lineJoin='round';
  for(let j of [10,5,4,3,2,1,0,12]){
    g.beginPath();
    for(let r of w.roads)if(r.kind===j&&!r.underground)trace(g,r.p);
    g.strokeStyle=j===10?'#5197ae':j<=1?'#77766d':j===12?'#636567':'#c3beae';
    g.lineWidth=j===12?23:j<=1?13:j===10?9:8;
    g.stroke();
  }
  const tex=new T.CanvasTexture(can);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=software?1:16;
  return tex;
}
export const LANDSCAPE_N=768,LANDSCAPE_GRID=48,LANDSCAPE_STEP=24,LANDSCAPE_RADIUS=900,LANDSCAPE_MARGIN=272;
export const landscapeVertexIndex=(i,j)=>j*(LANDSCAPE_N+1)+i;

// Lightweight terrain beyond the high-resolution street cells.
export function landscape(w,software=false,materials=null){
  const n=LANDSCAPE_N,geom=new T.PlaneGeometry(n*LANDSCAPE_STEP,n*LANDSCAPE_STEP,n,n);
  geom.rotateX(-Math.PI*.5);
  const pos=geom.attributes.position,arr=pos.array,count=pos.count;
  const color=new Uint8Array(count*3);
  const cHi=new T.Color(0xe1e7e4),cLo=new T.Color(0xf9f7f3);
  const hiR=cHi.r*255,hiG=cHi.g*255,hiB=cHi.b*255;
  const loR=cLo.r*255,loG=cLo.g*255,loB=cLo.b*255;
  let r=rng(182);
  for(let i=0,p3=0;i<count;i++,p3+=3){
    const x=arr[p3],z=arr[p3+2],h=w.height(x,z);
    const bodies=w.hydro.cell(Math.floor(x/96),Math.floor(z/96));
    let floor=h-(byTracks(x,z,38)?21.6:2.85);
    if(bodies)for(const a of bodies)if(a.y!==undefined&&x>=a.minX-38&&x<=a.maxX+38&&z>=a.minZ-38&&z<=a.maxZ+38)floor=Math.min(floor,a.y-3.5);
    arr[p3+1]=floor;
    const s=.77+r()*.33;
    if(h>145){
      color[p3]=Math.min(255,(hiR*s+.5)|0);
      color[p3+1]=Math.min(255,(hiG*s+.5)|0);
      color[p3+2]=Math.min(255,(hiB*s+.5)|0);
    }else{
      color[p3]=Math.min(255,(loR*s+.5)|0);
      color[p3+1]=Math.min(255,(loG*s+.5)|0);
      color[p3+2]=Math.min(255,(loB*s+.5)|0);
    }
  }
  w.infra.lowerBackdrop(pos,n,24);
  geom.setAttribute('color',new T.Uint8BufferAttribute(color,3,true));
  geom.computeVertexNormals();
  // Draw just the surrounding part of the DEM, not all 1.18 million triangles.
  let grid=LANDSCAPE_GRID;
  const group=new T.Group();
  group.matrixAutoUpdate=false;group.matrixWorldAutoUpdate=false;
  const material=new T.MeshLambertMaterial({vertexColors:true,map:valleyMap(w,software)});
  if(software)material.map.anisotropy=1;
  // The valley mesh is a distant backdrop. It must not form a second
  // ceiling through the ramps underneath the detailed street geometry.
  const u=materials?.uniforms;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
      sunDirection:u?.sunDirection||{value:new T.Vector3(-0.6,0.64,0.4)},
      daylight:u?.daylight||{value:1},
      amber:u?.amber||{value:0},
      gameTime:u?.gameTime||{value:0},
      outdoor:u?.outdoor||{value:1},
    });
    const shared='varying vec3 vWorldPos; varying vec3 vWorldNormal;\n';
    shader.vertexShader=shared+shader.vertexShader.replace('#include <begin_vertex>',[
      '#include <begin_vertex>',
      'vWorldPos = transformed;',
      'vWorldNormal = normal;'
    ].join('\n'));
    shader.fragmentShader=shared+'uniform float daylight; uniform float amber; uniform float gameTime; uniform float outdoor; uniform vec3 sunDirection;\n'+
      AERIAL_FOG_GLSL+CLOUD_SHADOW_GLSL+[
        'float mHash(vec2 p){vec3 p3=fract(vec3(p.xyx)*0.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}',
        'float mNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mHash(i),mHash(i+vec2(1,0)),f.x),mix(mHash(i+vec2(0,1)),mHash(i+vec2(1,1)),f.x),f.y);}\n',
      ].join('\n')+shader.fragmentShader
      .replace('#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\nif(dot(vViewPosition,vViewPosition)<11664.)discard;')
      .replace('#include <color_fragment>',[
        '#include <color_fragment>',
        'float n0=mNoise(vWorldPos.xz*.15), n1=mNoise(vWorldPos.xz*.048), n2=mNoise(vWorldPos.xz*.015), n3=mNoise(vWorldPos.xz*.004);',
        'float canopy=n0*.18+n1*.42+n2*.28+n3*.12;',
        'float slope=clamp((1.-vWorldNormal.y)*5.2,0.,1.);',
        'vec3 rock=mix(vec3(.46,.43,.38),vec3(.72,.66,.57),n0*.25+n1*.50+n2*.25);',
        'float isGreen=step(diffuseColor.r*1.04,diffuseColor.g);',
        'vec3 forestTint=mix(vec3(.78,.86,.74),vec3(1.16,1.12,.92),n2*.65+n3*.35);',
        'float crownShade=0.70+0.54*canopy;',
        'diffuseColor.rgb*=mix(vec3(1.),forestTint*crownShade,isGreen);',
        'float ridgeRock=smoothstep(.16,.72,slope+(n2-.45)*.28+(n0-.5)*.10);',
        'diffuseColor.rgb=mix(diffuseColor.rgb,rock,ridgeRock*isGreen*.58);',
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
  const posAttr=geom.getAttribute('position'),normAttr=geom.getAttribute('normal'),colAttr=geom.getAttribute('color'),uvAttr=geom.getAttribute('uv');
  const stride=n+1;
  for(let iz=0;iz<n;iz+=grid)for(let ix=0;ix<n;ix+=grid){
    const idx=new Uint32Array(grid*grid*6);
    let ptr=0;
    for(let j=iz;j<iz+grid;j++)for(let i=ix;i<ix+grid;i++){
      const k=landscapeVertexIndex(i,j);
      idx[ptr++]=k;idx[ptr++]=k+stride;idx[ptr++]=k+1;
      idx[ptr++]=k+1;idx[ptr++]=k+stride;idx[ptr++]=k+stride+1;
    }
    let g=new T.BufferGeometry();
    g.setAttribute('position',posAttr);g.setAttribute('normal',normAttr);
    g.setAttribute('color',colAttr);g.setAttribute('uv',uvAttr);
    g.setIndex(new T.BufferAttribute(idx,1));
    let x=(ix+grid*.5-n*.5)*LANDSCAPE_STEP,z=(iz+grid*.5-n*.5)*LANDSCAPE_STEP;
    g.boundingSphere=new T.Sphere(new T.Vector3(x,w.rawHeight(x,z),z),LANDSCAPE_RADIUS);
    const m=new T.Mesh(g,material);m.userData.x=x;m.userData.z=z;m.userData.margin=LANDSCAPE_MARGIN;
    m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false;
    group.add(m);
  }
  return group;
}

