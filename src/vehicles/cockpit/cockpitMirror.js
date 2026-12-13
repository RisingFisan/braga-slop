import * as T from 'three';
import {Batch,tint} from '../../render/geometry.js';
import {clamp} from '../../core/math.js';

const W=768,H=156,F=259,mid=58;
const asphalt='#585e69',rubber=0x10171d;
const swatch=c=>'#'+c.toString(16).padStart(6,'0');
const walls=[0xd4cdc1,0xe5cfba,0xe1bb97,0xc0caca,0xc59d81,0xd1c4b5,0xe6e1d9];

function corners(w,h,r){
  const u=w*.5,v=h*.5;
  return [[-u+r,-v],[u-r,-v],[u,-v+r],[u,v-r],[u-r,v],[-u+r,v],[-u,v-r],[-u,-v+r]];
}
function pane(b,w,h,x,y,ww,hh,depth){
  const pts=corners(w,h,h*.134);
  const uv=([a,d])=>[(x+(a/w+.5)*ww)/W,1-(y+(.5-d/h)*hh)/H];
  for(let i=0;i<pts.length;i++){
    const p=pts[i],q=pts[(i+1)%pts.length];
    b.tri([0,0,depth],[...p,depth],[...q,depth],0xffffff,0,[...uv([0,0]),...uv(p),...uv(q)]);
  }
}

// The side glasses and interior mirror sample different, overlapping parts
// of one wide rear view. It is projected from the local street inventory
// and actual traffic instead of rendering the whole WebGL scene three times.
export function mirrors(b,k){
  const panes=new Batch();
  const housing=(w,h,position,uv,side)=>{
    b.in(...position,()=>{
      b.poly(corners(w+.018,h+.019,h*.19),-.017,.043,rubber);
      b.poly(corners(w+.006,h+.008,h*.16),.004,.003,0x59636b);
      if(side)b.poly(corners(w+.024,h+.021,h*.216),-.051,.046,k.color);
      else{
        b.box(0,-h*.5-.013,-.009,.052,.013,.024,0x1d242b);
        b.panel(.07,-h*.5-.006,.005,.009,.0023,0x83d8ba);
      }
    });
    panes.in(...position,()=>pane(panes,w,h,...uv,.0066));
  };
  const Z=k.roofFront-(k.van?.155:.092),Y=k.spec.roof-(k.van?.126:.096);
  const X=k.van?-.04:-.024;
  const joint=[X,Y+.041,Z-.037];
  b.beam([X,k.spec.roof-.035,k.roofFront+.014],joint,.024,.016,rubber);
  b.beam(joint,[X,Y,Z-.022],.023,.024,rubber);
  housing(k.van?.295:.226,k.van?.091:.061,[X,Y,Z,.267],[226,28,316,82],false);
  for(const s of [-1,1]){
    const x=s*(k.W+.105),z=k.baseFront+(k.van?.385:k.rs?.453:.323),y=k.belt+(k.van?.24:.158);
    const start=[s*(k.side-.012),k.belt+.038,k.baseFront+.241];
    b.beam(start,[x-s*.043,y-.031,z-.068],.053,.052,rubber);
    b.tri([s*k.side,k.belt-.017,k.baseFront],[s*k.side,k.belt-.017,k.baseFront+.348],
      [s*(k.side-.022),k.belt+.156,k.baseFront+.226],rubber);
    const height=k.van?.167:.093,width=k.van?.202:.184;
    housing(width,height,[x,y,z,s*(s===1?.558:.422)],
      [s<0?129:431,k.van?0:15,208,k.van?156:111],true);
  }
  let ctx,map;
  if(typeof document!=='undefined'){
    const c=document.createElement('canvas');c.width=W;c.height=H;
    ctx=c.getContext('2d',{alpha:false});
    map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    map.minFilter=T.LinearFilter;map.generateMipmaps=false;
  }else map=new T.DataTexture(new Uint8Array([95,129,149,255]),1,1);
  const material=new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false});
  material.addEventListener('dispose',()=>map.dispose());
  return {mesh:panes.mesh(material,false,false),ctx,map,time:0,frames:0};
}

function paint(g,p,c){
  if(p.length<3)return;
  g.fillStyle=c;g.beginPath();g.moveTo(p[0][0],p[0][1]);
  for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);
  g.closePath();g.fill();
}
function lens(g,x,y,w,h,c){
  g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fillStyle=c;g.fill();
}
function glassSky(g,day,paved){
  const sky=g.createLinearGradient(0,0,0,mid);
  sky.addColorStop(0,'#689bb8');sky.addColorStop(1,'#daebed');
  g.fillStyle=sky;g.fillRect(0,0,W,H);
  const hills=[[0,H]];
  for(let i=0;i<=30;i++)hills.push([i*W/30,mid-6+Math.sin(i*1.14)*2.57+Math.cos(i*.319)*4]);
  hills.push([W,H]);paint(g,hills,'#739582');
  g.fillStyle=paved?'#bab5a9':'#809963';g.fillRect(0,mid,W,H-mid);
  if(day<.2){g.fillStyle='#19283c';g.fillRect(0,0,W,mid-8)}
}

function traffic(g,entry){
  const {x,y,z,v,w,near,day}=entry;
  const scale=F/z,h=scale*v.spec.roof,u=scale*w*.5;
  const body=v.color??0x757983,c=swatch(body);
  const box=(a,b,c,d,color)=>{g.fillStyle=color;g.fillRect(x+u*a,y-b*h,c*u,d*h)};
  lens(g,x,y,Math.max(1,u*1.14),Math.max(1,h*.089),'#403e3d');
  if(v.spec.bike){
    box(-.22,.55,.44,.55,'#1c2026');box(-.63,.88,1.26,.5,c);
    lens(g,x,y-h,Math.max(.7,u*.33),Math.max(.7,u*.33),'#343f47');
    box(-.28,.6,.56,.165,near?'#fff5ba':'#fa5641');
    return;
  }
  for(const side of [-.9,.61])box(side,.276,.29,.26,'#1e2328');
  paint(g,[[x-u*.98,y-h*.33],[x-u*.93,y-h*.62],[x-u*.742,y-h*.93],[x-u*.62,y-h],
    [x+u*.62,y-h],[x+u*.742,y-h*.93],[x+u*.93,y-h*.62],[x+u*.98,y-h*.33]],c);
  paint(g,[[x-u*.856,y-h*.622],[x-u*.66,y-h*.909],[x+u*.66,y-h*.909],
    [x+u*.856,y-h*.622]],'#2f4555');
  box(-1,.577,2,.437,c);
  box(-.98,.478,1.96,.29,swatch(tint(body,.733)));
  box(-.42,.372,.84,.105,'#272d34');
  box(-.203,.282,.406,.078,'#e2e1d8');
  for(const side of [-.91,.54]){
    box(side,.45,.37,.11,near?day<.66?'#fffbd9':'#d7e3db':v.braking?'#ff3e1a':'#921120');
    if(near&&day<.62)lens(g,x+u*(side+.185),y-h*.396,Math.max(.8,u*.324),Math.max(.8,h*.154),'#fff3b682');
  }
}

// A separate road deck has its own elevations, retaining walls and portal
// cuts. Follow the same surveyed cross-sections as the visible road here.
function passage(g,s,local,clipped){
  const {a,b,bore,route}=s;
  const edge=(p,side,h=0,inset=0)=>{
    const u=side*(p.half-inset);
    return local(p.x+p.rx*u,p.z+p.rz*u,p.h+h);
  };
  const full=(h,color)=>paint(g,clipped([edge(a,-1,h),edge(a,1,h),edge(b,1,h),edge(b,-1,h)]),color);
  full(0,bore?'#3d424a':asphalt);
  if(a.road.lanes>1&&Math.floor(a.s/3.3)%2===0){
    for(let i=1;i<a.road.lanes;i++){
      const u=i*2/a.road.lanes-1;
      paint(g,clipped([edge(a,u-.014),edge(a,u+.014),edge(b,u+.014),edge(b,u-.014)]),'#cbc7b5');
    }
  }
  if(bore)full(4.513,'#303744');
  for(const sign of [-1,1]){
    const wall=(low,topA,topB,c)=>paint(g,clipped([
      edge(a,sign,low),edge(b,sign,low),edge(b,sign,topB),edge(a,sign,topA)
    ]),c);
    if(bore){
      wall(0,4.513,4.513,route.via?'#888f9a':'#6f737b');
      wall(.32,.43,.43,'#c7c7ba');
      wall(2.62,2.77,2.77,Math.floor(a.s/4)%2?'#9fa9ae':'#fff4bf');
    }else if(route.tunnel)wall(0,Math.max(.35,-a.delta),Math.max(.35,-b.delta),'#b2b1ab');
    else{wall(0,.41,.41,'#878d93');wall(.77,.85,.85,'#afb4b8')}
  }
}

// Clip road ribbons before projection, including the strip under the car.
// Buildings and other traffic are depth sorted together so a side street
// can hide a vehicle until it reaches the intersection.
function draw(g,w,car,k,nearby){
  const day=w?.flightScenery?.mat?.uniforms?.daylight?.value??1;
  glassSky(g,day,Math.abs(car.x)<620&&Math.abs(car.z)<385);
  const ca=Math.cos(car.a),sa=Math.sin(car.a);
  const x=car.x-sa*.84,z=car.z+ca*.84;
  const height=car.y+k.eyeY;
  const tilt=Math.sin(car.root.rotation.x),bank=Math.sin(car.root.rotation.z);
  const local=(u,v,Y)=>{
    const a=(u-x)*ca+(v-z)*sa,b=(v-z)*ca-(u-x)*sa;
    return [a,Y-height+b*tilt-a*bank,b];
  };
  const project=p=>[W*.5+p[0]*F/p[2],mid-p[1]*F/p[2]];
  const near=.61;
  const clipped=pts=>{
    let last=pts.at(-1),out=[];
    for(const p of pts){
      if((p[2]<near)!==(last[2]<near)){
        const t=(near-last[2])/(p[2]-last[2]);
        out.push(project([last[0]+(p[0]-last[0])*t,last[1]+(p[1]-last[1])*t,near]));
      }
      if(p[2]>=near)out.push(project(p));
      last=p;
    }
    return out;
  };
  const route=w?.infra?.routes?.[car.level];
  const roadLevel=route?0:car.y-(w?.height?.(car.x,car.z)??car.y);
  const roadY=(X,Z)=>(w?.height?.(X,Z)??car.y)+roadLevel;
  const list=[],streets=[];
  for(const s of route?.segments||[]){
    if(Math.abs(s.x-x)>88||Math.abs(s.z-z)>88)continue;
    const [u,,v]=local(s.x,s.z,s.h);
    if(v>-6&&Math.abs(u)<v*1.6+17)list.push({z:v,deck:s});
  }
  for(const s of w?.segments?.query(x,z,82)||[]){
    const r=s.road;
    if(r.kind>5||s.len<.037||r.underground||route&&r.passage!==undefined)continue;
    const a=local(s.ax,s.az,roadY(s.ax,s.az)),b=local(s.bx,s.bz,roadY(s.bx,s.bz));
    const max=Math.max(a[2],b[2]);
    if(max<-r.width||Math.min(a[0],b[0])>max*1.57+r.width||Math.max(a[0],b[0])< -max*1.57-r.width)continue;
    const X=(a[2]-b[2])/s.len,Z=(b[0]-a[0])/s.len;
    const ribbon=h=>clipped([[a[0]+X*h,a[1],a[2]+Z*h],[b[0]+X*h,b[1],b[2]+Z*h],
      [b[0]-X*h,b[1],b[2]-Z*h],[a[0]-X*h,a[1],a[2]-Z*h]]);
    const h=r.width*.5;
    paint(g,ribbon(h+1.49),'#bebbb1');
    streets.push([ribbon(h),r.kind===5?'#bdb3a3':asphalt]);
    if(r.lanes>1&&r.kind<=2)streets.push([ribbon(.091),'#cccaba']);
  }
  for(const [p,c] of streets)paint(g,p,c);
  for(const h of w?.buildings?.query(x,z,85)||[]){
    if(h.type===7||h.size<2.1)continue;
    const lower=h.ground,top=lower+h.height,p=h.rings[0];
    const main=h.style?.color??h.exterior?.colour??walls[h.seed%walls.length];
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
      const ax=p[j],az=p[j+1],bx=p[i],bz=p[i+1];
      if((x-ax)*(bz-az)-(z-az)*(bx-ax)<0)continue;
      const a=local(ax,az,lower-.78),b=local(bx,bz,lower-.78);
      const far=Math.max(a[2],b[2]);
      if(far<near||Math.min(a[0],b[0])>far*1.52||Math.max(a[0],b[0])< -far*1.52)continue;
      const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz);
      if(L<.26)continue;
      const shade=.856+dx*.136/L;
      const P=clipped([a,b,local(bx,bz,top),local(ax,az,top)]);
      if(!P.length)continue;
      list.push({z:Math.max(.1,(a[2]+b[2])*.5),wall:P,tone:swatch(tint(main,shade)),h,ax,az,dx,dz,L});
    }
  }
  const tree=p=>{
    const q=local(p.x,p.z,w.height(p.x,p.z));
    if(q[2]<2||Math.abs(q[0])>q[2]*1.7+4)return;
    const [u,v]=project(q);list.push({tree:true,x:u,y:v,z:q[2]});
  };
  for(const p of w?.points?.query(x,z,62)||[])if(p.kind<=1)tree(p);
  for(const p of w?.furniture?.query(x,z,62)||[])if(p.kind==='tree')tree(p);
  for(const v of nearby||[]){
    if(!v.spec||v===car||v.root?.visible===false||v.spec.flight)continue;
    const p=local(v.x,v.z,v.y);
    if(p[2]<.65||p[2]>84||Math.abs(p[0])>p[2]*1.54+2)continue;
    const [u,j]=project(p),a=v.a-car.a;
    list.push({v,x:u,y:j,z:p[2],near:Math.cos(a)>0,day,w:v.spec.w+Math.abs(Math.sin(a))*v.spec.len*.63});
  }
  list.sort((a,b)=>b.z-a.z);
  for(const e of list){
    if(e.deck){passage(g,e.deck,local,clipped);continue}
    if(e.v){traffic(g,e);continue}
    if(e.tree){
      const r=F/e.z;g.fillStyle='#645949';g.fillRect(e.x-r*.103,e.y-r*4,r*.206,r*4);
      lens(g,e.x,e.y-r*4.6,r*2.15,r*2.51,'#466644');
      lens(g,e.x-r*.38,e.y-r*5.26,r*1.78,r*1.95,'#63865a');
      continue;
    }
    paint(g,e.wall,e.tone);
    const {h,ax,az,dx,dz,L}=e;
    if(e.z>57||L<2.2||h.height<2.43)continue;
    const count=Math.max(1,Math.min(11,Math.floor(L/2.87)));
    const step=h.height/Math.max(1,h.floors);
    for(let i=0;i<count;i++){
      const u=(i+.5)/count;
      const p=local(ax+u*dx,az+u*dz,h.ground);
      if(p[2]<near||Math.abs(p[0])>p[2]*1.59)continue;
      const [x0,y0]=project(p),sc=F/p[2],width=Math.min(sc*1.31,Math.abs(dx*ca+dz*sa)*sc*.6/count);
      for(let j=0;j<Math.min(4,h.floors);j++){
        const Y=y0-sc*(j+.78)*step;
        if(Y>H||Y+sc*.58*step<0)continue;
        g.fillStyle=day<.5&&(i+j)%3===0?'#ead1a0':'#48515a';
        g.fillRect(x0-width*.5,Y,width,sc*.5*step);
      }
    }
  }
  g.fillStyle='rgba(6,19,44,'+(.654*(1-day)+.055)+')';g.fillRect(0,0,W,H);
  if(day<.66){
    for(const e of list){
      if(!e.v||e.v.spec.bike||!e.near)continue;
      const r=F/e.z,h=r*e.v.spec.roof;
      for(const s of [-1,1]){
        const X=e.x+s*r*e.w*.364,Y=e.y-h*.395;
        lens(g,X,Y,r*.23,r*.138,'#ffe9b970');
        lens(g,X,Y,r*.121,r*.067,'#fffae5');
      }
    }
  }
  const glaze=g.createLinearGradient(0,0,0,H);
  glaze.addColorStop(0,'#98c2dc38');glaze.addColorStop(.66,'#53779511');glaze.addColorStop(1,'#151c275c');
  g.fillStyle=glaze;g.fillRect(0,0,W,H);
}

export function updateMirrors(view,w,car,k,nearby,dt,snap){
  if(!view.ctx)return;
  view.time-=dt;
  if(!snap&&view.time>0)return;
  view.time=Math.abs(car.speed)>.15?.075:.16;
  draw(view.ctx,w,car,k,nearby);
  view.map.needsUpdate=true;view.frames++;
}

