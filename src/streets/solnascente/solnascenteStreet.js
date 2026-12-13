import {S} from '../../render/surfaces.js';
import {both,circle} from '../../scenery/architecture.js';
import {clamp} from '../../core/math.js';
import {CHANNEL,SETTS,KERB,PAVEMENT} from '../../world/paving.js';
import {stencil,trace,roadPoint} from '../../scenery/roadpaint.js';
import {metres,bearing} from '../../world/sites/solnascentePlots.js';
import {white,ivory,metal,slate} from './solnascenteDetails.js';

// The granite carriageway is unpainted all the way to the bend. This
// is a soldier course of slightly darker stone along the water channel.
// Follow the outside edge of each parking recess and stop at cross streets.
const shades=[0x74736f,0x726f6d,0x807d77,0x6e6f69,0x747575,0x7d7a74];
export function solMarkings(t,r){
  if(t.lod>=2)return;
  const {length}=trace(r),half=r.width*.5;
  const step=t.lod?.873:.372;
  for(let i=0,d=4.907;d<length-3.919;i++,d+=step){
    const {x,z,dir}=roadPoint(r,d);
    if(x<t.x||x>=t.x+96||z<t.z||z>=t.z+96)continue;
    const c=Math.cos(dir),s=Math.sin(dir);
    for(const side of both){
      const offset=t.w.streetParking?.offset(x,z,dir,side,half)||0;
      const edge=side*(half+offset);
      const at=u=>t.paving.typeAt(x+u*c,z+u*s);
      const k=at(edge+side*.081);
      if(k!==KERB&&k!==PAVEMENT)continue;
      if(at(edge-side*.061)!==CHANNEL||at(edge-side*.249)!==SETTS)continue;
      const color=shades[(i+(side>0?1:3))%shades.length];
      stencil(t,x,z,dir,.009,SETTS).rect(edge-side*.212,0,.136,step-.021,color);
    }
  }
}

function sign(b,w,u,v,a,kind){
  const [x,z]=metres(u,v),h=w.floor(x,z,null);
  const start=b.tex.length;
  b.in(x,h,z,a,()=>{
    b.cyl(0,1.228,0,.038,.045,2.669,0x797f7c,7);
    b.cyl(0,.141,0,.059,.074,.481,slate,8);
    if(kind==='mirror'){
      b.beam([0,2.351,0],[0,2.472,.155],.084,.062,slate);
      b.ell(0,2.513,.108,.379,.379,.088,metal,12,8);
      circle(b,0,2.513,.196,.386,0xc85138,24);
      circle(b,0,2.513,.202,.361,0xc7d6d8,24,S.mirrorGlass);
      return;
    }
    if(kind==='yield'){
      b.poly([[-.491,2.777],[0,1.933],[.491,2.777]],.042,.057,0x848582);
      b.tri([-.474,2.764,.075],[0,1.967,.075],[.474,2.764,.075],0xc4221e);
      b.tri([-.334,2.679,.083],[0,2.101,.083],[.334,2.679,.083],ivory);
      return;
    }
    const blue=0x185592;
    b.box(0,2.439,.049,.793,.793,.069,blue);
    b.panel(0,2.439,.088,.757,.757,white);
    b.panel(0,2.439,.092,.714,.714,blue);
    b.tri([-.335,2.173,.1],[.335,2.173,.1],[0,2.755,.1],white);
    const ink=0x263139;
    for(let i=-2;i<=2;i++)b.panel(.102*i,2.201,.113,.067,.028,ink);
    circle(b,.04,2.523,.115,.042,ink,8);
    for(const [a,d] of [
      [[-.014,2.362],[.026,2.473]],[[.022,2.459],[-.103,2.39]],
      [[.033,2.46],[.116,2.397]],[[-.009,2.368],[.093,2.229]],
      [[-.009,2.368],[-.116,2.229]],
    ])b.beam([...a,.117],[...d,.117],.033,.022,ink);
  });
  b.cutaway(start);
}

function line(b,A,B,weight){
  const [x,y,z]=A,[u,h,v]=B;
  const n=6;
  let last=A;
  for(let i=1;i<=n;i++){
    const t=i/n,sag=t*(1-t)*weight;
    const next=[x+t*(u-x),y+t*(h-y)-sag,z+t*(v-z)];
    b.beam(last,next,.03,.032,0x3e4144);
    last=next;
  }
}
function utilityPoles(b,w){
  const mast=(u,v,h)=>{
    const [x,z]=metres(u,v),y=w.floor(x,z,null);
    b.cyl(x,y+h*.479,z,.079,.132,h*1.042,0x6c6963,7);
    b.cyl(x,y+h-.611,z,.116,.122,.199,0x484745,7);
    for(const offset of [0,.333,.666]){
      b.box(x,y+h-.129-offset,z,.243,.054,.072,0x545450);
      b.cyl(x+.102,y+h-.104-offset,z,.056,.053,.08,0xb6b9b2,6);
    }
    return [x,y+h-.123,z];
  };
  const id=b.tex.length;
  const A=mast(-16.111,-17.272,7.764),B=mast(-8.697,-6.301,8.145);
  const C=mast(12.882,27.979,8.356),D=mast(20.335,21.04,8.144);
  const down=([x,y,z],i)=>[x+.096,y-i*.333,z];
  for(let i=0;i<3;i++){
    line(b,down(A,i),down(B,i),1.348);
    line(b,down(B,i),down(C,i),4.587);
    if(i===2)line(b,down(C,i),down(D,i),1.181);
  }
  b.cutaway(id);
}
export function approach(b,w){
  sign(b,w,9.466,-3.69,bearing-Math.PI*.5,'yield');
  const [x,z]=metres(1.49,-5.02);
  const mirror=w.streetSigns.query(x,z,.92).find(p=>p.kind==='traffic_mirror');
  if(mirror)sign(b,w,1.49,-5.02,(Number(mirror.dir)-180)*Math.PI/180,'mirror');
  const yaw=bearing+Math.atan2(19.4,13.14);
  sign(b,w,8.754,20.18,yaw+Math.PI*.5,'zebra');
  sign(b,w,17.71,18.889,yaw-Math.PI*.5,'zebra');
  utilityPoles(b,w);
}

// Low, separately surfaced crossings over the planted strip. Their tops
// meet the verge, not the higher sidewalk, so walking heights stay intact.
export function driveway(b,w,u,span){
  const top=(x,z)=>{
    const [X,Z]=metres(x,z);
    return [X,w.height(X,Z)+.052,Z];
  };
  const left=u-span*.5,right=u+span*.5;
  const n=Math.ceil(span/1.211);
  for(let i=0;i<n;i++){
    const a=left+(right-left)*i/n,c=left+(right-left)*(i+1)/n;
    const x=(a+c)*.5;
    let start=0,end=0;
    for(let v=1.768;v<4.796;v+=.096){
      if(w.paving.typeAt(...metres(x,v))>=0)continue;
      if(!start)start=v;
      end=v;
    }
    if(end-start<.116)continue;
    const d=clamp(start-.217,1.751,3.911),e=Math.min(end+.239,4.918);
    b.face(top(a,e),top(c,e),top(c,d),top(a,d),0xaba598,S.interlock,
      [a*.522,e*.546,c*.522,e*.546,c*.522,d*.546,a*.522,d*.546]);
  }
}
