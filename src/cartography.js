import {dist2,clamp,distance,metres,TAU,mix,mod} from './math.js';

const gold='#ffc84b',green='#88e2c6',ink='#101a21';
const types=['#62717a','#367897','#305c4b','#416851','#4f6551','#344049','#475461','#457863','#558a63','#4e92a5'];
const column=new Path2D('M0 -7L8 -3H-8Z M-6 -1H-4V4H-6Z M-1 -1H1V4H-1Z M4 -1H6V4H4Z M-7 5H7V7H-7Z');
const car=new Path2D('M-7 2L-5 -4Q-4 -5 -3 -5H3Q4 -5 5 -4L7 2V5H4V3H-4V5H-7ZM-4 -1H4L3 -3H-3Z');
const food=new Path2D('M-6 -6H-5V-2H-4V-6H-3V-2H-2V-6H-1V-1Q-1 0-3 1V6H-4V1Q-6 0-6-1ZM2 0Q2-6 5-6V6H4V1H2Z');
const cafe=new Path2D('M-6-3H4V-2H7V2H4Q3 6-1 6T-6 2Z M5-1V1H6V-1ZM-4-7H-3L-2-4H-3ZM0-7H1L2-4H1Z');
const groceries=new Path2D('M-7-6H-4L-3-4H7L5 2H-3L-5-5H-7ZM-4 4H-1V6H-4ZM3 4H6V6H3Z');
const serviceSymbols={
  fuel:new Path2D('M-6 6V-6H2V-1H4V3H5V-2L3-5H5L7-2V4H3V1H2V6ZM-4-4H0V-1H-4Z'),
  gym:new Path2D('M-8-2H-7V-4H-4V-1H4V-4H7V-2H8V2H7V4H4V1H-4V4H-7V2H-8Z'),
  hotel:new Path2D('M-7-5H-5V1H-1V-3H5L7-1V5H5V3H-5V5H-7ZM-4-3H-2V0H-4Z')
};
const arrow=new Path2D('M0 -10 L7.8 7 L0 4.5 L-7.8 7Z');
function circle(g,x,y,r,color,outline,width=1) {
  g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=color;g.fill();
  if(outline){g.strokeStyle=outline;g.lineWidth=width;g.stroke()}
}
function poly(g,p) {
  g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
}
function fillPoly(g,obj,color) {
  g.beginPath();for(let ring of obj.rings){poly(g,ring);g.closePath()}
  g.fillStyle=color;g.fill('evenodd');
}
function stroke(g,p,color,width) {
  g.beginPath();poly(g,p);g.strokeStyle=color;g.lineWidth=width;g.stroke();
}
function drawMap(g,w,x,z,W,H,zoom,radar=false){
  const u=W/(2*zoom),v=H/(2*zoom);
  const local=zoom>.49;
  g.fillStyle='#28373e';g.fillRect(0,0,W,H);
  g.save();
  g.translate(W/2,H/2);g.scale(zoom,zoom);g.translate(-x,-z);
  let large=Math.max(u,v)>1450;
  let areas=large?w.allAreas:w.areas.query(x,z,u,v);
  let roads;
  if(large)roads=w.roads;
  else {
    let segs=w.segments.query(x,z,u+12,v+12);
    roads=new Set(segs.map(s=>s.road));
  }
  for(let k of [5,4,2,3,7,0,6,8,1,9]){
    if(large&&[0,6,8].includes(k))continue;
    for(let a of areas){
      if(a.kind!==k||a.minX>x+u||a.minZ>z+v||a.maxX<x-u||a.maxZ<z-v)continue;
      if((a.maxX-a.minX)*zoom>1)fillPoly(g,a,types[k]);
    }
  }
  let buildings=local?w.buildings.query(x,z,u,v):[];
  if(local) {
    for(let b of buildings){
      fillPoly(g,b,b.special||[5,6].includes(b.type)?'#455966':'#3e4c56');
      if(zoom>1.31){
        g.lineWidth=.85/zoom;g.strokeStyle='#253139';g.stroke();
      }
    }
  }
  g.lineCap='round';g.lineJoin='round';
  for(let r of roads){
    if(r.kind===10)stroke(g,r.p,'#4380a2',Math.max(r.width,1.1/zoom));
    if(r.kind===11)stroke(g,r.p,'#17292f',Math.max(r.width,1.26/zoom));
    if(r.kind===12)stroke(g,r.p,'#627482',r.width);
    if(r.kind<10 && r.kind<=((local)?9:3)&&!(r.flags&4))stroke(g,r.p,'#202e38',Math.max(r.width+.84,1.37/zoom));
  }
  for(let r of roads){
    const type=r.kind;
    if(type>9 || type>(zoom<.07?2:zoom<.16?3:zoom<.38?6:9))continue;
    const c=type<2?'#b4bfc1':type<=3?'#a1aeb5':type===6?'#9ca8a7':type<=5?'#87959e':'#75858d';
    if(r.flags&4){
      if(local){
        g.setLineDash([3,5]);stroke(g,r.p,'#536373',Math.max(.85/zoom,r.width*.4));g.setLineDash([]);
      }
    }else{
      const px=type<2?2.16:type<4?1.31:type===6?1.47:.74;
      stroke(g,r.p,c,Math.max(px/zoom,r.width*(type>6?.82:.855)));
    }
  }
  if(!radar){
    g.strokeStyle='#c7d7e6a3';g.setLineDash([8/zoom,5/zoom]);g.lineWidth=1.6/zoom;
    g.strokeRect(w.bounds[0],w.bounds[1],w.bounds[2]-w.bounds[0],w.bounds[3]-w.bounds[1]);g.setLineDash([]);
    g.font='bold '+(12/zoom)+'px Manrope';g.textAlign='center';g.textBaseline='middle';
    let labels=[];
    if(zoom<.43){
      for(let [X,Z,name] of [[-400,-190,'CENTRO HISTÓRICO'],[2000,-1260,'GUALTAR'],[4110,-824,'BOM JESUS'],[4628,633,'SAMEIRO'],[-4328,-830,'TIBÃES'],[-898,-2221,'DUME'],[226,750,'SÃO LÁZARO'],[-1145,287,'MAXIMINOS'],[-1128,-1285,'REAL'],[-3889,6107,'PRISCOS'],[2933,3122,'FALPERRA'],[265,-4277,'PALMEIRA'],[-1964,2178,'FERREIROS'],[2158,1420,'LAMAÇÃES'],[942,-586,'SÃO VICTOR'],[-451,5145,'LAMAS']]){
        if(labels.some(([i,j])=>Math.abs(X-i)*zoom<133&&Math.abs(Z-j)*zoom<30))continue;
        labels.push([X,Z]);g.fillStyle='#e2ededd5';g.fillText(name,X,Z);
      }
    }else{
      let names=new Set();
      for(let r of roads){
        if(!r.name||r.flags&4||r.kind>=7||names.has(r.name))continue;
        const p=r.p,n=p.length-2;
        const a=p[0],b=p[1],c=p[n],d=p[n+1];
        const X=(a+c)*.5,Z=(b+d)*.5;
        let width=g.measureText(r.name).width*zoom;
        if(Math.hypot(c-a,d-b)*zoom<width*.82||Math.abs(x-X)>u||Math.abs(z-Z)>v)continue;
        if(labels.some(([i,j])=>Math.abs(X-i)*zoom<width*.84&&Math.abs(Z-j)*zoom<40))continue;
        labels.push([X,Z]);names.add(r.name);
        g.save();g.translate(X,Z);g.rotate(Math.atan2(d-b,c-a)+(c<a?Math.PI:0));
        g.lineWidth=2.74/zoom;g.strokeStyle='#24323a';g.strokeText(r.name,0,0);
        g.fillStyle='#e5ecee';g.fillText(r.name,0,0);g.restore();
      }
    }
  }
  g.restore();
}
function dot(g,x,y,color,type,scale=1) {
  g.save();g.translate(x,y);g.scale(scale,scale);
  if(type==='target'){
    g.rotate(Math.PI/4);g.fillStyle=ink;g.fillRect(-7,-7,14,14);
    g.fillStyle=color;g.fillRect(-5.4,-5.4,10.8,10.8);g.fillStyle=ink;g.fillRect(-2,-2,4,4);
  }else if(serviceSymbols[type]){
    circle(g,0,0,10,ink,color,1.35);g.fillStyle=color;
    g.fill(serviceSymbols[type],'evenodd');
  }else if(type==='food'||type==='cafes'||type==='groceries'){
    circle(g,0,0,10,ink,color,1.35);g.fillStyle=color;
    g.fill(type==='food'?food:type==='cafes'?cafe:groceries,'evenodd');
  }else if(type==='car'){
    circle(g,0,0,9,ink,color,1.3);g.fillStyle=color;g.fill(car,'evenodd');
  }else{
    circle(g,0,0,10,ink,color,1.1);g.fillStyle=color;g.fill(column);
  }
  g.restore();
}
function playerArrow(g,x,y,angle,size=1){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(size,size);
  g.lineJoin='round';g.lineWidth=3.3;g.strokeStyle='#16232a';g.stroke(arrow);
  g.fillStyle='#fff';g.fill(arrow);g.restore();
}
function routeShape(g,route,project,zoom){
  if(route.length<2)return;
  g.save();g.beginPath();g.lineWidth=4.4;g.lineJoin='round';g.lineCap='round';
  for(let i=0;i<route.length;i++){
    let [x,y]=project(route[i]);
    if(i===0)g.moveTo(x,y);else g.lineTo(x,y);
  }
  g.strokeStyle='#524029';g.stroke();g.lineWidth=2.83;g.strokeStyle=gold;g.stroke();g.restore();
}
export class Radar{
  constructor(canvas,world,places){
    this.canvas=canvas;canvas.width=canvas.height=400;
    this.ctx=canvas.getContext('2d');
    this.texture=document.createElement('canvas');
    this.texture.width=this.texture.height=792;
    this.w=world;this.places=places;this.center=null;
    this.last=0;this.next=0;
  }
  indoor(driver,visit,t){
    const g=this.ctx,p=visit.player,r=visit.room;
    const yaw=this.north?0:driver.yaw,C=Math.cos(yaw),S=Math.sin(yaw);
    const scale=169/Math.hypot(r.width,r.depth);
    const xy=o=>[scale*(C*o.x+S*o.z),scale*(-S*o.x+C*o.z)];
    g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,200,200);
    g.save();g.translate(100,100);
    circle(g,0,0,96,'#122229','#192830',5);g.clip();
    g.save();g.rotate(-yaw);g.scale(scale,scale);r.map(g);g.restore();
    const [ex,ez]=xy(r.exit),[cx,cz]=xy(r.counter),[px,pz]=xy(p);
    circle(g,ex,ez,10,green,ink,1.8);
    g.save();g.translate(ex,ez);g.rotate(-yaw);
    g.beginPath();g.moveTo(-4,0);g.lineTo(0,4);g.lineTo(4,0);g.moveTo(0,4);g.lineTo(0,-5);
    g.strokeStyle=ink;g.lineWidth=2;g.stroke();g.restore();
    const path=visit.activities.route();
    if(r.machines){
      const on=visit.activities.work?.m;
      for(const m of r.machines){
        const [u,v]=xy(m);
        if(on&&m!==on)continue;
        circle(g,u,v,6.6,m===on?green:gold,ink,1.31);
        g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
        g.font='800 9px Manrope, sans-serif';g.fillText(String(m.index),u,v+.49);
      }
    }else if(path){
      routeShape(g,[p,...path],xy,scale);
      dot(g,...xy(path.at(-1)),gold,'target',.919);
      circle(g,cx,cz,3.55,green,ink,1.4);
    }else{
      if(r.rooms)for(const m of r.rooms)circle(g,...xy(m),4.4,'#d4c2ec',ink,1.22);
      circle(g,cx,cz,13.2+Math.sin(4*t)*1.6,'#ffd65135');
      dot(g,cx,cz,gold,'target',r.rooms?.86:1.18);
    }
    playerArrow(g,px,pz,p.a-yaw,1.043);
    g.restore();
  }
  draw(driver,jobs,nav,now,force=false){
    if(!force&&now<this.next)return;
    this.next=now+.044;
    const p=driver.position,yaw=this.north?0:driver.yaw;
    let zoom=driver.driving?(p.spec?.flight?(p.agl>135?.155:p.agl>38?.239:.412):p.spec?.bike?.81:.58):1.04;
    const scale=3,dim=this.texture.width;
    if(!this.center||this.center.zoom!==zoom||distance(p,this.center)*zoom>31){
      this.center={x:p.x,z:p.z,zoom};
      drawMap(this.texture.getContext('2d'),this.w,p.x,p.z,dim,dim,zoom*scale,true);
    }
    const g=this.ctx;
    g.setTransform(2,0,0,2,0,0);
    g.clearRect(0,0,200,200);
    g.save();g.translate(100,100);g.beginPath();g.arc(0,0,96,0,TAU);g.clip();
    g.save();g.rotate(-yaw);
    g.drawImage(this.texture,(this.center.x-p.x)*zoom-dim/(2*scale),(this.center.z-p.z)*zoom-dim/(2*scale),dim/scale,dim/scale);
    g.restore();
    const C=Math.cos(yaw),S=Math.sin(yaw);
    const xy=l=>[(C*(l.x-p.x)+S*(l.z-p.z))*zoom,(-S*(l.x-p.x)+C*(l.z-p.z))*zoom];
    let shadow=g.createRadialGradient(0,0,23,0,0,99);
    shadow.addColorStop(0,'#00000000');shadow.addColorStop(.71,'#07192325');shadow.addColorStop(1,'#05121899');
    g.fillStyle=shadow;g.fillRect(-100,-100,200,200);
    routeShape(g,nav.route,xy,zoom);
    let used=[];
    for(let l of this.places){
      if(this.landmarks===false)break;
      const [x,y]=xy(l);
      if(x*x+y*y>80*80||x*x+y*y<28*28||jobs.target?.id===l.id)continue;
      if(used.some(([a,b])=>dist2(x,y,a,b)<27*27))continue;
      used.push([x,y]);dot(g,x,y,jobs.visits.has(l.id)?green:'#edf0e7','land',.79);
    }
    if(!driver.driving) {
      let [x,y]=xy(driver.car);
      let d=Math.hypot(x,y);
      if(d<97){
        if(d<22){x*=22/(d||1);y*=22/(d||1)}
        dot(g,x,y,green,'car',.92);
      }
    }
    if(jobs.target){
      let [x,y]=xy(jobs.target),d=Math.hypot(x,y);
      let k=clamp(d,26,81)/(d||1);
      dot(g,x*k,y*k,gold,'target',1.125);
    }
    g.fillStyle='rgba(236,251,255,.17)';g.beginPath();g.moveTo(0,0);g.arc(0,0,47,-2.16+driver.yaw-yaw,-.98+driver.yaw-yaw);g.fill();
    playerArrow(g,0,0,driver.position.a-yaw,1.24);
    const nX=-S*83,nY=-C*83;
    circle(g,nX,nY,10.4,'#102029');
    g.font='800 12px Manrope';g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText('N',nX,nY+.6);
    g.restore();
    g.strokeStyle='#ffffff41';g.lineWidth=1.1;g.beginPath();g.arc(100,100,95,0,TAU);g.stroke();
    g.strokeStyle='#18242a';g.lineWidth=5;g.beginPath();g.arc(100,100,97.7,0,TAU);g.stroke();
  }
}


export class StreetMap{
  constructor(canvas,world,places,driver,nav,jobs,onSelect) {
    this.canvas=canvas;this.g=canvas.getContext('2d',{alpha:false});
    this.w=world;this.places=places;this.driver=driver;this.nav=nav;this.jobs=jobs;
    this.zoom=1.13;
    this.x=driver.position.x;this.z=driver.position.z;
    this.onSelect=onSelect;this.focus=null;this.drag=null;this.pins=[];
    canvas.addEventListener('wheel',e=>{
      e.preventDefault();
      this.scale(Math.exp(-e.deltaY*.00155),e.offsetX,e.offsetY);
    },{passive:false});
    const touches=new Map();
    const fingers=()=>{
      const [a,b]=touches.values();
      return {x:(a.u+b.u)*.5,y:(a.v+b.v)*.5,width:Math.hypot(a.u-b.u,a.v-b.v)};
    };
    canvas.addEventListener('pointerdown',e=>{
      if(touches.size>=2)return;
      canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';
      touches.set(e.pointerId,{u:e.offsetX,v:e.offsetY});
      if(touches.size===2){
        const {x,y,width}=fingers();
        this.pinch={anchor:this.unproject(x,y),width:Math.max(width,1),zoom:this.zoom};
        this.drag=null;
      }else this.drag={u:e.offsetX,v:e.offsetY,x:this.x,z:this.z};
    });
    canvas.addEventListener('pointermove',e=>{
      if(!touches.has(e.pointerId))return;
      touches.set(e.pointerId,{u:e.offsetX,v:e.offsetY});
      if(touches.size===2&&this.pinch){
        const {x,y,width}=fingers(),p=this.pinch;
        this.zoom=clamp(p.zoom*width/p.width,.032,5.7);
        this.x=p.anchor.x-(x-this.W/2)/this.zoom;
        this.z=p.anchor.z-(y-this.H/2)/this.zoom;
        this.bound();this.draw();return;
      }
      if(!this.drag)return;
      this.x=this.drag.x-(e.offsetX-this.drag.u)/this.zoom;
      this.z=this.drag.z-(e.offsetY-this.drag.v)/this.zoom;
      this.bound();this.draw();
    });
    canvas.addEventListener('pointerup',e=>{
      if(!touches.delete(e.pointerId))return;
      if(this.pinch){
        if(!touches.size){this.pinch=null;canvas.style.cursor=''}
        return;
      }
      if(!this.drag)return;
      const isPress=Math.hypot(e.offsetX-this.drag.u,e.offsetY-this.drag.v)<6;
      this.drag=null;canvas.style.cursor='';
      if(!isPress)return;
      let pick=null,best=20;
      for(let {l,x,z} of this.pins){
        let d=Math.hypot(e.offsetX-x,e.offsetY-z);
        if(d<=best){best=d;pick=l}
      }
      if(!pick){
        let a=this.unproject(e.offsetX,e.offsetY);
        this.w.keepInBounds(a,4);
        let point=this.w.openAt(a.x,a.z,.5);
        // Keep arbitrary pins on reachable ground when a tap lands in water.
        if(this.w.water(point.x,point.z)){
          const edge=this.w.nearestRoad(a.x,a.z,{minKind:1,maxKind:9,limit:340});
          if(!edge||this.w.water(edge.x,edge.z))return;
          point=this.w.openAt(edge.x,edge.z,.5);
        }
        let s=this.w.nearestRoad(point.x,point.z,{named:true,limit:48});
        pick={...point,id:'custom',name:s?.road.name||'Custom waypoint',category:'Waypoint',info:'A point you picked on the map.'};
      }
      this.onSelect(pick);
    });
    canvas.addEventListener('pointercancel',()=>{
      this.drag=null;this.pinch=null;touches.clear();canvas.style.cursor='';
    });
  }
  bound(){
    this.x=clamp(this.x,this.w.bounds[0],this.w.bounds[2]);
    this.z=clamp(this.z,this.w.bounds[1],this.w.bounds[3]);
  }
  unproject(u,v){return {x:this.x+(u-this.W/2)/this.zoom,z:this.z+(v-this.H/2)/this.zoom}}
  project(p){return [this.W/2+(p.x-this.x)*this.zoom,this.H/2+(p.z-this.z)*this.zoom]}
  scale(k,u=this.W/2,v=this.H/2){
    let anchor=this.unproject(u,v);
    this.zoom=clamp(this.zoom*k,.032,5.7);
    this.x=anchor.x-(u-this.W/2)/this.zoom;
    this.z=anchor.z-(v-this.H/2)/this.zoom;
    this.bound();this.draw();
  }
  center(p,zoom=1.18){
    this.x=p.x;this.z=p.z;this.zoom=zoom;this.draw();
  }
  focusStreet(p){
    let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
    for(const road of p.sections)for(let i=0;i<road.p.length;i+=2){
      minX=Math.min(minX,road.p[i]);maxX=Math.max(maxX,road.p[i]);
      minZ=Math.min(minZ,road.p[i+1]);maxZ=Math.max(maxZ,road.p[i+1]);
    }
    const span=Math.max(maxX-minX,maxZ-minZ);
    if(span>3200)return this.center(p,.91);
    const zoom=clamp(Math.min((this.W-74)/(maxX-minX+55),(this.H*.68)/(maxZ-minZ+55)),.061,2.4);
    this.center({x:(minX+maxX)*.5,z:(minZ+maxZ)*.5+this.H*.094/zoom},zoom);
  }
  fit(){
    this.center({x:0,z:1000},Math.max(.032,Math.min(this.W/13200,this.H/13400)));
  }
  draw(){
    const can=this.canvas,W=this.W=can.clientWidth,H=this.H=can.clientHeight;
    if(W<1||H<1)return;
    const px=Math.min(2,window.devicePixelRatio||1);
    if(can.width!==Math.round(W*px)||can.height!==Math.round(H*px)){
      can.width=Math.round(W*px);can.height=Math.round(H*px);
    }
    const g=this.g;g.setTransform(px,0,0,px,0,0);
    drawMap(g,this.w,this.x,this.z,W,H,this.zoom);
    routeShape(g,this.nav.route,p=>this.project(p),this.zoom);
    if(this.focus?.sections){
      g.save();g.lineCap='round';g.lineJoin='round';g.beginPath();
      for(const road of this.focus.sections){
        for(let i=0;i<road.p.length;i+=2){
          const a=this.project({x:road.p[i],z:road.p[i+1]});
          if(!i)g.moveTo(...a);else g.lineTo(...a);
        }
      }
      g.strokeStyle='#c3973a6e';g.lineWidth=11;g.stroke();
      g.strokeStyle=gold;g.lineWidth=3.48;g.stroke();g.restore();
    }
    const list=(this.results||this.places).filter(p=>p!==this.focus);
    if(this.jobs.target&&!list.some(p=>p.id===this.jobs.target.id)&&this.jobs.target.id!==this.focus?.id)list.push(this.jobs.target);
    if(this.focus)list.push(this.focus);
    this.pins=[];
    for(let l of list){
      const [x,z]=this.project(l);
      if(x<-15||z<-15||x>W+15||z>H+15)continue;
      const target=l.id===this.jobs.target?.id,foc=l===this.focus;
      const color=target||foc?gold:this.jobs.visits.has(l.id)?green:
        l.group==='gym'?'#97cefd':l.group==='hotel'?'#cdb4fa':l.group==='fuel'?'#f9c177':l.group==='food'?'#ff9b79':l.group==='cafes'?'#f8cb96':l.group==='groceries'?'#a1ebc2':'#eef3e9';
      if(!target&&!foc&&this.pins.some(a=>dist2(x,z,a.x,a.z)<20*20)){
        if(l.business&&this.pins.some(a=>a.l.door===l.door))continue;
        circle(g,x,z,3.8,color,ink,1.3);
      }else{
        if(foc)circle(g,x,z,20,'#ffc84b2a',gold,1.5);
        dot(g,x,z,color,target?'target':l.group||'land',target?1.38:1.04);
      }
      this.pins.push({x,z,l});
    }
    const [x,z]=this.project(this.driver.position);
    if(!this.driver.driving){
      const [u,v]=this.project(this.driver.car);
      if(Math.hypot(x-u,z-v)>15)dot(g,u,v,green,'car',1.14);
    }
    circle(g,x,z,18,'#ffffff27');playerArrow(g,x,z,this.driver.position.a,1.3);
    if(this.focus){
      let [u,v]=this.project(this.focus);
      g.font='800 13px Manrope';
      const text=this.focus.name,width=Math.min(W-40,g.measureText(text).width+24);
      let left=clamp(u-width*.5,12,W-width-12);
      if(u>0&&v>0&&u<W&&v<H){
        g.fillStyle=gold;g.beginPath();g.roundRect(left,v-63,width,32,8);g.fill();
        g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink;
        g.fillText(text,left+width/2,v-46.5,width-14);
      }
    }
    let scale=[5,10,20,50,100,200,500,1000,2000,5000].find(n=>n*this.zoom>47)||5000;
    g.fillStyle='#13242ae8';
    g.beginPath();g.roundRect(16,H-50,41+scale*this.zoom,34,6);g.fill();
    g.lineWidth=1.5;g.strokeStyle='white';g.beginPath();g.moveTo(36,H-29);g.lineTo(36,H-24);
    g.lineTo(36+scale*this.zoom,H-24);g.lineTo(36+scale*this.zoom,H-29);g.stroke();
    g.fillStyle='white';g.font='700 11px Manrope';g.textAlign='center';g.textBaseline='middle';
    g.fillText(metres(scale),36+scale*this.zoom/2,H-37);
  }
}

