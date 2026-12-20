import {mall,ikea,atNova,floorNo,concessions,units as novaUnits,fixtures as novaFixtures,counters as novaCounters,courts,runs,X as nx,Z as nz,A as na} from '../world/sites/nova.js';
import {drawGlyph,glyphColor,placeGlyph,vehicleGlyph,targetGlyph} from './mapicons.js';
import {dist2,clamp,distance,metres,TAU,inside} from '../core/math.js';
import {id as parqueId,parkingWalls,parkingBays,UPPER,A as angle,X as px,Z as pz,banks,voids,inParque} from '../world/sites/bragaParque.js';
import {fixtures as parqueFixtures,counters as parqueCounters} from '../world/sites/bragaRetail.js';
import {GARAGE,inCentre,X,Z,A,walks,ramp,id as minhoId,columns,bays,walkWidth,walkLength} from '../world/sites/minhocenter.js';
import {fixtures,units,counters} from '../world/sites/minhoRetail.js';

const gold='#ffc84b',green='#88e2c6',ink='#101a21';
const types=['#62717a','#367897','#305c4b','#416851','#4f6551','#344049','#475461','#457863','#558a63','#4e92a5'];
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
function minhoPlan(g,lower){
  g.save();g.translate(X,Z);g.rotate(A);
  if(lower){
    g.fillStyle='#283641';g.fillRect(-23,1,163,117);
    g.fillStyle='#394c59';
    for(const {u,v} of bays)g.fillRect(u-2.36,v-1.21,4.72,2.42);
    g.fillStyle='#798992';
    for(const [u,v] of columns)g.fillRect(u-.63,v-.63,1.26,1.26);
    g.fillStyle='#aac3be';g.fillRect(-26,15,4,18);
  }else{
    for(const q of units){
      g.save();g.translate(q.u,q.v);g.rotate(q.a);
      g.fillStyle='#283740';g.fillRect(-q.w/2,-q.d,q.w,q.d);
      g.fillStyle='#52727a';g.fillRect(-q.w/2+.24,-q.d+.24,q.w-.48,q.d-.5);g.restore();
    }
    g.fillStyle='#334753';
    for(const f of fixtures)if(f.v< -51||f.kind==='palm'||f.kind==='lounge')g.fillRect(f.u-f.w/2,f.v-f.d/2,f.w,f.d);
    for(const q of counters)circle(g,q.u,q.v,1.4,gold);
  }
  for(const {mid,door,v,top,hand} of walks){
    if(lower){g.fillStyle='#283641';g.fillRect(door-3.2,v-walkWidth/2,6.4,1-v+walkWidth/2)}
    g.fillStyle=green;
    for(const k of [-1,1]){
      const y=v+k*walkWidth/4;
      g.fillRect(mid-walkLength/2,y-.86,walkLength,1.72);
    }
    stroke(g,[top+hand*2,v-1.5,top,v,top+hand*2,v+1.5],ink,.52);
  }
  g.fillStyle='#4296b8';g.fillRect(ramp.u-ramp.half,ramp.top,ramp.half*2,ramp.end-ramp.top);
  g.restore();
}
function parquePlan(g,upper,lower){
  g.save();g.translate(px,pz);g.rotate(angle);
  if(lower){
    g.fillStyle='#283641';g.fillRect(96,-90,60,170);
    g.fillStyle='#66868a';
    for(const [x,z] of parkingBays)g.fillRect(x-2.5,z-1.3,5,2.6);
    g.fillStyle=ink;
    for(const [x,z,w,d] of parkingWalls)g.fillRect(x-w/2,z-d/2,w,d);
    circle(g,144.5,-83.85,1.16,green);
    g.restore();return;
  }
  if(upper)for(const [x,z,w,d] of voids){
    g.fillStyle=ink;g.fillRect(x-w/2,z-d/2,w,d);
  }
  for(const {u,v,w,d,a,kind} of parqueFixtures[+upper]){
    g.save();g.translate(u,v);g.rotate(a);
    g.fillStyle=kind==='lift'?green:kind==='wall'||kind==='acoustic'?'#192a35':'#66868a';
    g.fillRect(-w/2,-d/2,Math.max(.5,w),Math.max(.5,d));g.restore();
  }
  for(const {at,length} of banks){
    stroke(g,[...at(-length/2,0),...at(length/2,0)],green,3.8);
    stroke(g,[...at(-1,-1.3),...at(1,0),...at(-1,1.3)],ink,.55);
  }
  for(const {u,v,l} of parqueCounters.values())if(l===+upper)circle(g,u,v,1.16,gold);
  g.restore();
}
function novaPlan(g,w,l,zoom){
  g.save();g.translate(nx,nz);g.rotate(na);
  if(l===2)fillPoly(g,{rings:[w.nova.deck]},'#967c5d');
  if(l)for(const r of courts[l])fillPoly(g,{rings:[r]},ink);
  for(const {kind,u,v,w,d,a} of novaFixtures[l]){
    if(kind==='lintel')continue;
    g.save();g.translate(u,v);g.rotate(a);
    g.fillStyle=kind==='wall'?ink:'#66868a';
    g.fillRect(-w/2,-d/2,Math.max(.5,w),Math.max(.5,d));g.restore();
  }
  for(const q of runs)if(q.l===l||q.l+1===l){
    const {u,v,dir}=q;
    stroke(g,[u-7,v,u+7,v],green,3.55);
    stroke(g,[u-dir,v-1.3,u+dir,v,u-dir,v+1.3],ink,.52);
  }
  if(zoom>=4){
    g.fillStyle='#fffbec';g.textAlign='center';g.textBaseline='middle';
    g.font='bold '+(12/zoom)+'px Manrope';
    for(const q of [...novaUnits[l],...concessions[l]]){
      g.save();g.translate(q.u,q.v);g.rotate(q.a);g.translate(0,-(q.d||0)*.48);
      g.rotate(Math.cos(na+q.a)<0?Math.PI:0);
      g.fillText(q.name,0,0,q.w-.6);g.restore();
    }
  }
  g.restore();
  for(const p of novaCounters.values())if(floorNo(p.level)===l)circle(g,p.x,p.z,1.14,gold);
}
function drawMap(g,w,x,z,W,H,zoom,radar=false,lower=false,upper=false,novaFloor=0){
  const u=W/(2*zoom),v=H/(2*zoom);
  const local=zoom>.49||!!w.boundary;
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
  if(w.minho&&zoom>1.3&&(lower||buildings.some(b=>b.id===minhoId)))minhoPlan(g,lower);
  if(w.nova&&zoom>1.3&&buildings.some(b=>b.id===mall||b.id===ikea))novaPlan(g,w,novaFloor,radar?0:zoom);
  if(w.parque&&zoom>1.3&&buildings.some(b=>b.id===parqueId))parquePlan(g,upper,lower);
  if(!radar){
    g.strokeStyle='#c7d7e6a3';g.setLineDash([8/zoom,5/zoom]);g.lineWidth=1.6/zoom;
    if(w.boundary){g.beginPath();poly(g,w.boundary);g.closePath();g.stroke()}
    else g.strokeRect(w.bounds[0],w.bounds[1],w.bounds[2]-w.bounds[0],w.bounds[3]-w.bounds[1]);
    g.setLineDash([]);
    g.font='bold '+(12/zoom)+'px Manrope';g.textAlign='center';g.textBaseline='middle';
    let labels=[];
    if(w.boundary&&zoom<.95){
      // On a small screen the pins take priority over street names.
    }else if(zoom<.43){
      for(let [X,Z,name] of [[-400,-190,'CENTRO HISTÓRICO'],[2000,-1260,'GUALTAR'],[4110,-824,'BOM JESUS'],[4628,633,'SAMEIRO'],[-4328,-830,'TIBÃES'],[-898,-2221,'DUME'],[226,750,'SÃO LÁZARO'],[-1145,287,'MAXIMINOS'],[-1128,-1285,'REAL'],[-3889,6107,'PRISCOS'],[2933,3122,'FALPERRA'],[265,-4277,'PALMEIRA'],[-1964,2178,'FERREIROS'],[2158,1420,'LAMAÇÃES'],[942,-586,'SÃO VICTOR'],[-451,5145,'LAMAS']]){
        if(labels.some(([i,j])=>Math.abs(X-i)*zoom<133&&Math.abs(Z-j)*zoom<30))continue;
        labels.push([X,Z]);g.fillStyle='#e2ededd5';g.fillText(name,X,Z);
      }
    }else{
      let names=new Set();
      for(let r of roads){
        if(!r.name||r.flags&4||r.kind>=7||names.has(r.name))continue;
        const p=r.labelPath||r.p,n=p.length-2;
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
      for(const b of buildings){
        if(!b.label)continue;
        // Keep the first line of a two-line name on a narrow wing when
        // the map is fitted to the whole park.
        const compact=b.width*zoom<42;
        if(compact&&(b.label.length===1||b.width*zoom<26))continue;
        const lines=compact?1:b.label.length;
        g.save();g.translate(b.x,b.z);
        g.rotate(Math.cos(b.a)<0?b.a-Math.PI:b.a);
        g.font='800 '+(11/zoom)+'px Manrope';g.fillStyle='#edfbff';
        for(let i=0;i<lines;i++){
          g.fillText(b.label[i],0,(i-(lines-1)/2)*13/zoom,b.width*.88);
        }
        g.restore();
      }
    }
  }
  g.restore();
}
function dot(g,x,y,color,glyph,scale=1,mode='',visited=false){
  g.save();g.translate(x,y);g.scale(scale,scale);
  if(mode==='job'||mode==='pin'){
    // A filled diamond is a job objective. A pointed round marker is a
    // route chosen on the map. Both retain the destination pictogram.
    g.beginPath();
    if(mode==='job'){
      g.rotate(Math.PI/4);g.roundRect(-9.8,-9.8,19.6,19.6,3);g.rotate(-Math.PI/4);
    }else{
      g.arc(0,0,10.7,Math.PI*.73,Math.PI*2.27);g.lineTo(0,14.4);g.closePath();
    }
    g.fillStyle=gold;g.fill();g.strokeStyle=ink;g.lineWidth=1.7;g.stroke();
    drawGlyph(g,glyph,ink);
  }else{
    circle(g,0,0,11.3,ink);
    circle(g,0,0,10.1,ink,color,1.3);
    drawGlyph(g,glyph,color);
    if(visited){
      circle(g,7.7,7.5,4.6,green,ink,1.15);
      g.beginPath();g.moveTo(5.5,7.6);g.lineTo(7.2,9);g.lineTo(9.9,6.1);
      g.strokeStyle=ink;g.lineWidth=1.45;g.stroke();
    }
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
      dot(g,...xy(path.at(-1)),gold,r.rooms?'hotel':'pin',.919,'pin');
      circle(g,cx,cz,3.55,green,ink,1.4);
    }else{
      if(r.rooms)for(const m of r.rooms)circle(g,...xy(m),4.4,'#d4c2ec',ink,1.22);
      if(r.kiosks&&!visit.collecting)for(const k of r.kiosks)circle(g,...xy(k),4.4,gold,ink,1.22);
      circle(g,cx,cz,13.2+Math.sin(4*t)*1.6,'#ffd65135');
      dot(g,cx,cz,gold,r.rooms?'hotel':'pin',r.rooms?.86:1.05,'pin');
    }
    playerArrow(g,px,pz,p.a-yaw,1.043);
    g.restore();
  }
  draw(driver,jobs,nav,now,force=false){
    if(!force&&now<this.next)return;
    this.next=now+.044;
    const p=driver.position,yaw=this.north?0:driver.yaw;
    const lower=p.level===GARAGE,upper=p.level===UPPER,novaFloor=floorNo(p.level);
    const zoom=driver.flying||driver.driving&&p.spec?.flight?
      (p.agl>135?.155:p.agl>38?.239:.412):lower?(driver.driving?.93:1.55):inCentre(this.w,p.x,p.z)||inParque(this.w,p.x,p.z)||atNova(this.w,p)?2.33:driver.driving?(p.spec?.bike?.81:.58):1.04;
    const scale=3,dim=this.texture.width;
    if(!this.center||this.center.zoom!==zoom||this.center.lower!==lower||this.center.upper!==upper||this.center.novaFloor!==novaFloor||distance(p,this.center)*zoom>31){
      this.center={x:p.x,z:p.z,zoom,lower,upper,novaFloor};
      drawMap(this.texture.getContext('2d'),this.w,p.x,p.z,dim,dim,zoom*scale,true,lower,upper,novaFloor);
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
    const nX=-S*83,nY=-C*83;
    const used=[[nX,nY]];
    const crowded=(x,y)=>used.some(([u,v])=>dist2(x,y,u,v)<23**2);
    const rim=(point,max)=>{
      const [x,y]=xy(point),d=Math.hypot(x,y);
      if(!d)return [0,-26];
      const k=clamp(d,26,max)/d;
      return [x*k,y*k];
    };
    let goal;
    if(jobs.target){
      goal=rim(jobs.target,79);
      if(crowded(...goal))goal=rim(jobs.target,56);
      used.push(goal);
    }
    if(!driver.driving&&distance(p,driver.car)*zoom<96){
      const car=rim(driver.car,80);
      if(!crowded(...car)){
        dot(g,...car,green,vehicleGlyph(driver.car),.93);
        used.push(car);
      }
    }
    if(this.landmarks!==false)for(const l of this.places){
      const [x,y]=xy(l);
      if(x*x+y*y>80*80||x*x+y*y<26*26||jobs.target?.id===l.id||crowded(x,y))continue;
      const glyph=placeGlyph(l);
      used.push([x,y]);dot(g,x,y,glyphColor(glyph),glyph,.89,'',jobs.visits.has(l.id));
    }
    if(goal)dot(g,...goal,gold,targetGlyph(jobs),1.08,jobs.pin?'pin':'job');
    g.fillStyle='rgba(236,251,255,.17)';g.beginPath();g.moveTo(0,0);g.arc(0,0,47,-2.16+driver.yaw-yaw,-.98+driver.yaw-yaw);g.fill();
    playerArrow(g,0,0,driver.position.a-yaw,1.24);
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
        this.zoom=clamp(p.zoom*width/p.width,this.minZoom,5.7);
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
      if(!pick&&this.w.boundary){
        const {x,z}=this.unproject(e.offsetX,e.offsetY);
        const block=this.w.buildings.query(x,z,0).find(b=>inside(x,z,b.rings));
        if(block?.place&&(!this.results||this.results.includes(block.place)))pick=block.place;
      }
      if(!pick){
        if(!this.local)return;
        let a=this.unproject(e.offsetX,e.offsetY);
        if(this.w.boundary&&!this.w.contains(a.x,a.z))return;
        this.w.keepInBounds(a,4);
        let point=this.w.openAt(a.x,a.z,.5);
        // Keep arbitrary pins on reachable ground when a tap lands in water.
        if(this.w.water(point.x,point.z)){
          const edge=this.w.nearestRoad(a.x,a.z,{minKind:1,maxKind:9,limit:340});
          if(!edge||this.w.water(edge.x,edge.z))return;
          point=this.w.openAt(edge.x,edge.z,.5);
        }
        let s=this.w.nearestRoad(point.x,point.z,{named:true,limit:48});
        pick={...point,region:this.w.region,id:'custom',name:s?.road.name||'Custom waypoint',category:'Waypoint',info:'A point you picked on the map.'};
      }
      this.onSelect(pick);
    });
    canvas.addEventListener('pointercancel',()=>{
      this.drag=null;this.pinch=null;touches.clear();canvas.style.cursor='';
    });
  }
  get local(){return this.w===this.driver.w}
  get minZoom(){return this.w.boundary?Math.min(.6,this.fitZoom):.032}
  get fitZoom(){
    const [x,z,X,Z]=this.w.bounds;
    return Math.max(.032,Math.min((this.canvas.clientWidth-64)/(X-x),(this.canvas.clientHeight-70)/(Z-z)));
  }
  bound(){
    this.x=clamp(this.x,this.w.bounds[0],this.w.bounds[2]);
    this.z=clamp(this.z,this.w.bounds[1],this.w.bounds[3]);
  }
  unproject(u,v){return {x:this.x+(u-this.W/2)/this.zoom,z:this.z+(v-this.H/2)/this.zoom}}
  project(p){return [this.W/2+(p.x-this.x)*this.zoom,this.H/2+(p.z-this.z)*this.zoom]}
  scale(k,u=this.W/2,v=this.H/2){
    let anchor=this.unproject(u,v);
    this.zoom=clamp(this.zoom*k,this.minZoom,5.7);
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
    const [x,z,X,Z]=this.w.bounds;
    this.center({x:(x+X)/2,z:(z+Z)/2},this.fitZoom);
  }
  draw(){
    const can=this.canvas,W=this.W=can.clientWidth,H=this.H=can.clientHeight;
    if(W<1||H<1)return;
    const px=Math.min(2,window.devicePixelRatio||1);
    if(can.width!==Math.round(W*px)||can.height!==Math.round(H*px)){
      can.width=Math.round(W*px);can.height=Math.round(H*px);
    }
    const g=this.g;g.setTransform(px,0,0,px,0,0);
    drawMap(g,this.w,this.x,this.z,W,H,this.zoom,false,this.local&&this.driver.position.level===GARAGE,this.local&&this.driver.position.level===UPPER,this.local?floorNo(this.driver.position.level):0);
    if(this.local)routeShape(g,this.nav.route,p=>this.project(p),this.zoom);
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
    const [x,z]=this.local?this.project(this.driver.position):[Infinity,Infinity];
    const target=this.local?this.jobs.target:null,focus=this.focus;
    const same=(a,b)=>a&&b&&a.id===b.id&&distance(a,b)<.8;
    const special=[];
    const reserve=(l,active,focused)=>{
      let [u,v]=this.project(l);
      const nearPlayer=dist2(x,z,u,v)<25**2;
      if(nearPlayer)v+=v<51?35:-35;
      special.push({l,x:u,z:v,active,focused,nearPlayer});
    };
    // Job coordinates can be a taxi bay, pitch or counter some distance
    // from the associated landmark. Use the actual stage point.
    if(target)reserve(target,true,same(target,focus));
    if(focus&&!same(focus,target))reserve(focus,false,true);
    this.pins=[];
    const symbols=[],tiny=[];
    const iconScale=this.zoom<.18?.92:1.09;
    for(const l of this.results||this.places){
      const [u,v]=this.project(l);
      if(u<-14||v<-14||u>W+14||v>H+14||same(l,target)||same(l,focus))continue;
      if(special.some(a=>dist2(u,v,a.x,a.z)<30**2))continue;
      const glyph=placeGlyph(l),color=glyphColor(glyph);
      if(dist2(u,v,x,z)<23**2||symbols.some(a=>dist2(u,v,a.x,a.z)<(24*iconScale)**2)){
        // Keep a small, selectable mark for close neighbours. Paint these
        // first so a crowded street never hides a pictogram under a dot.
        if(l.business&&this.pins.some(a=>a.l.door===l.door))continue;
        if(this.pins.some(a=>dist2(u,v,a.x,a.z)<9**2))continue;
        tiny.push({u,v,color});
      }else symbols.push({x:u,z:v,glyph,color,l});
      this.pins.push({x:u,z:v,l});
    }
    for(const a of tiny)circle(g,a.u,a.v,3.55,a.color,ink,1.3);
    for(const a of symbols)dot(g,a.x,a.z,a.color,a.glyph,iconScale,'',this.jobs.visits.has(a.l.id));
    if(this.local&&!this.driver.driving){
      const [u,v]=this.project(this.driver.car);
      if(Math.hypot(x-u,z-v)>22&&!special.some(a=>dist2(u,v,a.x,a.z)<30**2))
        dot(g,u,v,green,vehicleGlyph(this.driver.car),1.09);
    }
    for(const a of special){
      if(a.nearPlayer)stroke(g,[...this.project(a.l),a.x,a.z],gold,1.6);
      if(a.focused)circle(g,a.x,a.z,21,'#ffc84b2a',gold,1.5);
      const mode=a.active?this.jobs.pin?'pin':'job':'';
      dot(g,a.x,a.z,gold,a.active?targetGlyph(this.jobs):placeGlyph(a.l),a.active?1.39:1.33,mode);
      this.pins.push(a);
    }
    if(this.local){circle(g,x,z,18,'#ffffff27');playerArrow(g,x,z,this.driver.position.a,1.3)}
    if(this.focus){
      const {x:u,z:v}=special.find(p=>p.focused);
      g.font='800 13px Manrope';
      const text=this.focus.name,width=Math.min(W-40,g.measureText(text).width+24);
      let left=clamp(u-width*.5,12,W-width-12);
      if(u>0&&v>0&&u<W&&v<H){
        const top=v<68?v+28:v-63;
        g.fillStyle=gold;g.beginPath();g.roundRect(left,top,width,32,8);g.fill();
        g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink;
        g.fillText(text,left+width/2,top+16.5,width-14);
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

