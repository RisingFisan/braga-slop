import earcut from 'earcut';
import {S} from '../render/surfaces.js';
import {UV_SCALE} from '../render/scale.js';
import {tint} from '../render/geometry.js';
import {clamp,mix} from '../core/math.js';
import {both,iron} from './architecture.js';
import {clump,LEAF_PALETTE} from './foliage.js';

export const glass=0x456880,metal=0xa7acaa,black=0x252c34,umber=0x965837,concrete=0xdfddd5;

// In the current façade frame, including nested frames for a side wing.
export function localFloor(b,w,u,v=0){
  const [x,y,z]=b.xyz(u,0,v);
  return w.floor(x,z,null)-y;
}

// Keep long, sloping forecourts on the terrain, with continuous paving UVs.
export function forecourt(b,w,left,right,back,front,color,tex=S.slabs,repeat=4,rise=.026){
  const cols=Math.ceil((right-left)/3),rows=Math.ceil((front-back)/3);
  const pt=(x,z)=>[x,localFloor(b,w,x,z)+rise,z];
  for(let i=0;i<cols;i++){
    const x=mix(left,right,i/cols),u=mix(left,right,(i+1)/cols);
    for(let j=0;j<rows;j++){
      const z=mix(back,front,j/rows),v=mix(back,front,(j+1)/rows);
      b.face(pt(x,z),pt(x,v),pt(u,v),pt(u,z),color,tex,
        [x/repeat,z/repeat,x/repeat,v/repeat,u/repeat,v/repeat,u/repeat,z/repeat]);
    }
  }
}

// Young, narrow-crowned trees along the approaches to the newer buildings.
export function sapling(b,w,x,z,seed){
  const y=localFloor(b,w,x,z),h=3.54+(seed%5)*.33;
  const start=b.tex.length;
  b.cyl(x,y+h*.45,z,.036,.087,h*.96,0x776044,6);
  for(let j=0;j<4;j++){
    const a=seed+j*2.39,dx=.57*Math.cos(a),dz=.57*Math.sin(a);
    b.beam([x,y+h*.42,z],[x+dx,y+h*.86,z+dz],.041,.035,0x836849);
    clump(b,x+dx,y+h*.92+j*.136,z+dz,.714,1.19,.686,LEAF_PALETTE.sapling[0],seed*17+j);
  }
  clump(b,x,y+h*1.31,z,.73,1.25,.78,LEAF_PALETTE.sapling[1],seed);
  b.cutaway(start);
}

export function letters(b,x,y,z,width,height,index,c=0xfff9ef){
  if(index<48||index>=112)throw Error('Missing lettering '+index);
  b.panel(x,y,z,width,height,c,S.words+Math.floor((index-48)/8),.987,.121,.006,(7-index%8)/8+.002);
}

export function curtain(b,x,y,z,width,height,cols,rows,frame=black,shade=glass) {
  const scale=width/cols,floor=height/rows;
  b.box(x,y+height/2,z-.131,width+.07,height,.23,frame);
  for(let i=0;i<cols;i++){
    const u=x-width/2+(i+.5)*scale;
    for(let j=0;j<rows;j++){
      const c=tint(shade,(i%7===1||i%8===2?.932:1.027)*(1-.17*(rows-j)/rows));
      b.panel(u,y+floor*(j+.5),z,scale-.056,floor-.052,c,S.glass);
      if(!j)b.panel(u,y+floor*.579,z+.02,scale,.048,frame);
    }
    if(i>0&&i%4===0)b.box(u-scale/2,y+height/2,z+.004,.12,height,.197,frame);
  }
}

// Work with the measured outline directly, including courtyards. The local
// +Z axis of each wall always points outdoors, regardless of polygon winding.
export function horizontal(b,rings,y,color,texture=0,repeat=4){
  const vertices=[],holes=[];
  for(const [i,r] of rings.entries()){
    if(i)holes.push(vertices.length/2);
    vertices.push(...r);
  }
  const faces=earcut(vertices,holes);
  const p=i=>[vertices[2*i],y,vertices[2*i+1]];
  for(let j=0;j<faces.length;j+=3){
    const a=p(faces[j]),d=p(faces[j+1]),e=p(faces[j+2]);
    b.tri(a,d,e,color,texture,[a[0]/repeat,a[2]/repeat,d[0]/repeat,d[2]/repeat,e[0]/repeat,e[2]/repeat]);
  }
}
export function frontage(b,rings,y,fn){
  for(const [h,r] of rings.entries()){
    let determinant=0;
    for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)determinant+=r[j]*r[i+1]-r[i]*r[j+1];
    const flip=(determinant>0)!==!!h;
    for(let i=0;i<r.length;i+=2){
      const j=(i+2)%r.length;
      const x=r[i],z=r[i+1],u=r[j],v=r[j+1];
      const width=Math.hypot(u-x,v-z);
      if(width<.01)continue;
      const angle=Math.atan2(v-z,u-x)+(flip?Math.PI:0);
      const cx=(x+u)*.5,cz=(z+v)*.5;
      b.in(cx,y,cz,angle,()=>fn(width,i/2,cx,cz,angle,h));
    }
  }
}
export function building(b,w,id,y,height,color,options={}){
  const h=typeof id==='number'?w.byId.get(id):id;
  if(!h)return;
  const {roof=0x898983,trim=0xaca89e,tex=S.stucco,face,bottom=null,wall=true}=options;
  horizontal(b,h.rings,y+height,roof,S.stone,UV_SCALE.flatRoof);
  if(options.arcade&&h.parts){
    // Use the reduced ground-level polygon to leave the mapped corridors
    // and passages physically open under the floors above.
    const bottom=options.arcade;
    horizontal(b,h.rings,y+bottom,tint(color,.73));
    for(let section of h.parts)frontage(b,section,y,(d,i,x,z,a)=>{
      const u=Math.cos(a)*d*.5,v=Math.sin(a)*d*.5;
      const lo=Math.min(w.height(x-u,z-v),w.height(x+u,z+v),w.height(x,z))-y-1.6;
      b.panel(0,(lo+bottom)*.5,0,d+.014,bottom-lo,options.baseColor||0x625e57,S.stone,d/UV_SCALE.podium,(bottom-lo)/UV_SCALE.podium);
      if(d<1.46)return;
      const base=w.height(x,z)-y;
      const n=Math.max(1,Math.floor(d/2.36));
      for(let j=0;j<n;j++){
        const x=(j+.5)*d/n-d*.5;
        const low=Math.min(base+.41,bottom-.77);
        b.panel(x,(low+bottom)*.5,.022,d/n-.188,bottom-low-.192,0x354858,S.glass);
        b.panel(x,low+.682,.032,d/n-.18,.057,0x929d9d);
      }
    });
  }
  frontage(b,h.rings,y,(d,i,x,z,a,inner)=>{
    const u=Math.cos(a)*d*.5,v=Math.sin(a)*d*.5;
    const low=(h.parts?options.arcade:null)??bottom??Math.min(-.51,w.height(x-u,z-v)-y-1.6,w.height(x+u,z+v)-y-1.6,w.height(x,z)-y-1.8);
    if(wall)b.panel(0,(height+low)*.5,0,d+.014,height-low,color,tex,d/UV_SCALE.podium,(height-low)/UV_SCALE.podium);
    if(trim)b.box(0,height-.044,.009,d+.047,.206,.246,trim);
    if(face)face(d,i,x,z,a,inner,low);
  });
}

export function slidingDoors(b,x,y,z,width=4.3,h=2.85,frame=metal,light=true){
  b.in(x,y,z,0,()=>{
    b.box(0,h*.5,.05,width+.18,h+.14,.175,frame);
    for(let s of both){
      for(let i=0;i<2;i++){
        const u=(i+.5)*s*width/4;
        b.panel(u,h*.49,.153,width/4-.052,h-.137,0x243f51,S.glass);
        b.panel(u,1.22,.164,width/4-.017,.113,0xe6e1d7);
        b.panel(u,.214,.164,width/4-.037,.22,frame);
        b.panel(u,1.46,.164,width/4-.017,.021,0xdcdcce);
      }
      b.box(s*.107,1.08,.219,.035,.568,.056,0xe1e7e2);
    }
    b.box(0,h+.053,.123,width+.246,.241,.372,frame);
    b.box(0,h-.057,.327,.321,.082,.08,iron);
    if(light)b.box(0,h-.147,.341,.13,.025,.02,0xaeec90,S.lamp);
    b.box(0,.01,.216,width+.1,.061,.55,tint(frame,.85));
  });
}

export function modernLamp(b,w,x,z,a){
  if(b.prop?.('streetLight',x,w.floor(x,z,null),z)===false)return;
  b.in(x,w.floor(x,z,null),z,a,()=>{
    b.cyl(0,3.376,0,.068,.121,6.879,0x535f66,8);
    b.cyl(0,.307,0,.143,.184,.692,0x535b60,8);
    b.beam([0,5.747,0],[0,6.917,.775],.089,.091,0x49525b);
    b.box(0,6.946,.763,.112,.129,1.581,0x41494d);
    b.box(0,6.919,1.503,.349,.161,.869,0x40484c);
    b.box(0,6.813,1.502,.231,.067,.669,0xffe6b8,S.lamp);
    (b.lights??=[]).push(b.xyz(0,6.813,1.502));
  });
}

export function streetLight(b,x,y,z,a=0,height=7){
  if(b.prop?.('streetLight',x,y,z)===false)return;
  b.in(x,y,z,a,()=>{
    b.cyl(0,height*.5,0,.063,.104,height,0x626568,8);
    b.cyl(0,.25,0,.174,.198,.632,0x858484,8);
    for(let s of both){
      b.beam([0,height-.82,0],[s*1.52,height,0],.093,.082,iron);
      b.box(s*1.627,height,0,.918,.118,.461,iron);
      b.box(s*1.677,height-.066,0,.767,.064,.387,0xffe6b2,S.lamp);
      (b.lights??=[]).push(b.xyz(s*1.677,height-.066,0));
    }
  });
}

export function roofServices(b,x,y,z,a,n=3){
  b.in(x,y,z,a,()=>{
    for(let i=0;i<n;i++){
      const u=(i-(n-1)*.5)*3.76;
      b.box(u,.72,0,3.2,1.44,2.1,0xcccac4,S.stone);
      for(let j=0;j<6;j++)b.box(u,.398+j*.147,1.063,2.827,.064,.085,0x59666e);
      for(let k of both){
        b.cyl(u+.783*k,1.489,0,.631,.631,.129,0x626a6d,12);
        b.cyl(u+.783*k,1.561,0,.156,.156,.071,metal,9);
      }
    }
  });
}
export function railing(b,x,y,z,d,h=1.03,tint=iron){
  b.box(x,y+h,z,d,.064,.084,tint);
  b.box(x,y+.166,z,d,.048,.077,tint);
  const n=Math.max(2,Math.ceil(d/1.76));
  for(let k=0;k<=n;k++)b.box(x+d*(k/n-.5),y+h/2,z,.046,h,.057,tint);
  for(let v of [.42,.65])b.box(x,y+v,z,d,.035,.05,tint);
}

export function curvedCanopy(b,x,y,z,w,d,h,colour){
  const P=(a,r,t)=>[x+w*r*Math.cos(a),y+t+h*r*Math.sin(a),z+d*r*Math.sin(a)];
  for(let j=0;j<44;j++){
    const a=j*Math.PI/22,u=(j+1)*Math.PI/22;
    b.tri(P(a,0,0),P(a,1,0),P(u,1,0),colour);
    b.face(P(a,1,0),P(a,1,-.28),P(u,1,-.28),P(u,1,0),tint(colour,1.163));
    b.tri(P(a,0,-.28),P(a,1,-.28),P(u,1,-.28),0x6a5a4f,S.stone);
    if(j%2===0)b.beam(P(a,.22,-.341),P(a,.973,-.341),.098,.114,0x524c49);
    if(j<22)b.beam(P(a,.95,-.317),P(u,.95,-.317),.04,.061,0xffd993,S.lamp);
  }
}

