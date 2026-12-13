import {clamp,distance,frame,hash,dist2,money} from '../core/math.js';
import {icon,esc} from '../ui/icons.js';
import {fits} from '../vehicles/placement.js';
import {spend} from '../progress/balance.js';

// Capacity, range in game kilometres and energy type. Distances are
// compressed for a small city, and a slow reserve keeps free roam playable.
const specs=[
  [56,103,'Petrol'],[38,121,'Petrol'],[58,107,'Petrol'],[72,139,'Diesel'],[68,88,'Petrol'],
  [15,89,'Petrol'],null,[.65,26,'Electric'],null,[114,104,'Electric']
];
export function power(model){
  const q=specs[model];
  if(!q)return null;
  return {capacity:q[0],range:q[1],type:q[2],unit:q[2]==='Electric'?'kWh':'L'};
}
export function tank(data,model){
  const n=data.tanks?.[model];
  return Number.isFinite(n)?clamp(n,0,1):.56;
}
export function tariffs(s){
  const f=(hash(Math.floor(s.canopyX),Math.floor(s.canopyZ))>>>0)%15;
  return {Petrol:(164+f)/100,Diesel:(154+f)/100,Electric:(39+f%8)/100};
}
const pumpCache=new WeakMap();
export function pumpDistance(s,p){
  let pumps=pumpCache.get(s);
  if(!pumps){
    const at=frame(s.canopyX,s.canopyZ,s.canopyA);
    pumps=s.pumps.map(([u,v])=>at(u,v));pumpCache.set(s,pumps);
  }
  let d=Infinity;
  for(let [x,z] of pumps)d=Math.min(d,dist2(x,z,p.x,p.z));
  return Math.sqrt(d);
}
export function rates(data,car,stop){
  const spec=power(car.model);
  if(!spec)return null;
  const price=tariffs(stop)[spec.type],level=tank(data,car.model);
  const max=spec.capacity*(1-level),offers=[];
  const free=data.refills===0;
  if(max>.002){
    offers.push({volume:max,price:free?0:Math.ceil(max*price),name:spec.unit==='L'?'Fill tank':'Full charge'});
    if(!free){
      const amount=Math.max(.01,Math.min(spec.capacity*.25,Math.max(1,data.cash)/price));
      if(amount+.001<max)offers.push({volume:amount,price:Math.ceil(amount*price-.00001),name:'Top up'});
      if(data.cash<1&&level<.17)offers.push({volume:spec.capacity*(.23-level),price:0,name:'Emergency reserve'});
    }
  }
  return {spec,level,price,offers,free};
}
export function positionCar(w,d,p,returning=false){
  const c=d.car;
  if(!power(c.model)||p.kind!=='fuel')return false;
  const at=frame(p.driveX,p.driveZ,p.driveA);
  for(const off of [0,.82,-.82,1.9,-1.9,3.54,-3.54]){
    const [x,z]=at(0,off);
    if(!fits(w,c.spec,x,z,p.driveA))continue;
    c.set(x,z,p.driveA,w,null);
    if(returning)d.enter(c);
    else if(d.intersectsCar(d.p.x,d.p.z,.46)){
      const pull=frame(x,z,p.driveA);
      for(const sign of [-1,1]){
        const [u,v]=pull(sign*(c.spec.w*.5+.802),.342);
        if(w.blocked(u,v,.46)||w.water(u,v))continue;
        d.travel(u,v,p.driveA+sign*1.346,false);break;
      }
    }
    return true;
  }
  return false;
}
export class Refuelling{
  constructor(g){
    this.g=g;this.lastCar=null;this.mileage=0;
    this.near=null;this.station=null;this.next=0;
  }
  nearby(force=false){
    const g=this.g,d=g.driver,p=d.position;
    if(d.ride||d.swimming||d.jump>.48||g.football.active||g.visits.active||g.jobs.locked||
      d.driving&&(!power(d.car.model)||Math.abs(d.car.speed)>1.25)||p.level!=null&&g.w.infra.separates(p.x,p.z,p.level))
      return this.near=null;
    if(!force&&this.next>g.t)return this.near;
    this.next=g.t+.098;
    let best=d.driving?4.71:3.1,q=null;
    for(const s of g.visits.food.fuel){
      if(Math.abs(p.x-s.canopyX)>40||Math.abs(p.z-s.canopyZ)>40)continue;
      const dist=pumpDistance(s,p);
      if(dist<best){best=dist;q=s}
    }
    this.near=q;
    return q;
  }
  get prompt(){
    const t=this.g.hud.lang;
    return t.text(power(this.g.driver.car.model)?.unit==='kWh'?'Charge':'Refuel')+' · '+this.near.name;
  }
  use(){
    const g=this.g,station=this.nearby(true);
    if(!station)return false;
    const c=g.driver.car;
    if(!power(c.model)||pumpDistance(station,c)>5.47||Math.abs(c.speed)>1.25){
      g.say('fuel',station.name,'Park a car, motorcycle, scooter or bus at a pump.');return true;
    }
    this.station=station;c.speed=c.slide=0;
    g.open('refuel');return true;
  }
  menu(){
    const g=this.g,l=g.hud.lang,s=this.station,c=g.driver.car;
    const {spec,level,price,offers,free}=rates(g.data,c,s);
    const pc=Math.round(level*100),electric=spec.unit==='kWh';
    const quantity=n=>(+n.toFixed(n<1?2:1))+' '+spec.unit;
    const rows=offers.map((offer,i)=>
      '<button class="row" data-action="fill-'+i+'" '+(offer.price>g.data.cash?'disabled':'')+'><span class="rowIcon fuel">'+icon('fuel',19)+
      '</span><span><b>'+l.text(offer.name)+'</b><small>'+quantity(offer.volume)+' · '+l.text(spec.type)+'</small></span><i>'+
      (offer.price?money(offer.price):l.text('Free'))+'</i></button>').join('');
    g.hud.el.subPane.innerHTML='<div class="single scroll stayMenu refuel"><div class="eyebrow">'+icon('fuel',18)+esc(s.street)+
      '</div><h2>'+esc(s.name)+'</h2><div class="pumpPanel"><div><b>'+esc(c.spec.name)+'</b><strong>'+pc+'%</strong></div>'+
      '<div class="pumpMeter"><span style="width:'+pc+'%"></span></div><div><span>'+quantity(level*spec.capacity)+' / '+
      quantity(spec.capacity)+'</span><span>'+l.text(spec.type)+' · €'+price.toFixed(2)+' / '+spec.unit+'</span></div></div>'+
      (free?'<p>First fill on the house</p>':'')+'<div class="stayRows">'+(rows||'<p>'+l.text(electric?'Fully charged':'Tank full')+'</p>')+
      '</div><small>Game prices and range are fictional.</small><div class="actions"><button class="action" data-action="resume">'+
      icon('leftTurn',16)+'Back</button></div></div>';
    l.apply(g.hud.el.subPane);
  }
  choose(cmd){
    const g=this.g;
    if(!cmd.startsWith('fill-')||g.hud.screen!=='refuel')return false;
    const s=this.station,c=g.driver.car;
    const {offers,level,spec}=rates(g.data,c,s);
    const offer=offers[Number(cmd.slice(5))];
    if(!offer||pumpDistance(s,c)>5.47||!spend(g.data,offer.price))return true;
    const next=clamp(level+offer.volume/spec.capacity,0,1);
    g.data.refills++;
    g.data.tanks[c.model]=next;c.reserve=false;
    g.visits.seen.add(s.source);g.data.venues=Array.from(g.visits.seen);
    this.fill={model:c.model,at:g.t,before:level,next};
    g.resume();g.audio.cue('power');g.hud.display.change();
    g.say('fuel',s.name,'+'+Number(offer.volume.toFixed(offer.volume<1?2:1))+' '+spec.unit+
      '  ·  '+Math.round(next*100)+'%  ·  '+Math.round(next*spec.range)+' km');
    return true;
  }
  draw(){
    const g=this.g,c=g.driver.car,el=g.hud.el.fuelBar;
    const spec=power(c.model);
    el.hidden=!spec;
    if(!spec)return;
    const progress=this.fill?.model===c.model?clamp((g.t-this.fill.at)/1.07,0,1):1;
    const level=progress<1?this.fill.before+(this.fill.next-this.fill.before)*progress:tank(g.data,c.model);
    const pc=Math.round(level*100);
    if(this.lastLevel!==pc||this.lastType!==spec.unit){
      this.lastLevel=pc;this.lastType=spec.unit;
      el.innerHTML=icon('fuel',14)+'<div><span style="width:'+pc+'%"></span></div><b>'+pc+'%</b>';
      el.classList.toggle('low',pc<15);
    }
  }
  tick(){
    const g=this.g,c=g.driver.car,model=c.model;
    if(c!==this.lastCar){this.lastCar=c;this.mileage=c.mileage;this.next=0}
    const moved=Math.max(0,c.mileage-this.mileage);this.mileage=c.mileage;
    const spec=specs[model];
    if(!g.driver.driving||!spec)return;
    const before=tank(g.data,model);
    const change=moved/(1000*spec[1])*(.934+.236*Math.min(1,Math.abs(c.speed)/c.spec.top));
    const level=clamp(before-change,0,1);g.data.tanks[model]=level;
    c.reserve=level<=0&&!g.jobs.locked;
    if(before>.15&&level<=.15)g.say('fuel','Low range','Find a filling station on the map.');
    if(before>0&&level===0)g.say('fuel','Reserve mode','Speed limited until refilled.');
  }
}
