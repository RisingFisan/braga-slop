import {Gym} from '../interiors/gyms.js';
import {Hotel} from '../interiors/hotels/hotels.js';
import {Activities,nearestMachine} from './activities.js';
import {Interior} from '../interiors/interiors.js';
import {design} from '../interiors/interiorLayout.js';
import {cityDirectory,approach,atOrderScreen} from '../world/food.js';
import {delivery} from '../jobs/contracts.js';
import {basePay} from '../jobs/rewards.js';
import {spend} from '../progress/balance.js';
import {asTime} from '../core/daytime.js';
import {damp,angDamp,distance,metres,money,hash,clamp} from '../core/math.js';
import {icon,esc} from '../ui/icons.js';
import {dishImage} from '../ui/menuArt.js';

// A menu for play, with a choice of quick and longer sprint bonuses. The
// room's display case and cooking station use the same local specialities.
const dishes={
  fruit:'Fruta da época',lanche:'Lanche',picnic:'Cesto de piquenique',espresso:'Café',toast:'Meia de leite e torrada',
  water:'Água fresca',daily:'Prato do dia',menu:'Menu do dia',
  massa:'Massa salteada',almôndegas:'Almôndegas',sopa:'Sopa do dia',salada:'Salada de verão',sandes:'Sandes mista',
  gelado:'Gelado artesanal', 'tíbias':'Tíbia de Braga',frigideira:'Frigideira',nata:'Pastel de nata',cookie:'Cookie de chocolate',
  sushi:'Sushi',pizza:'Pizza margherita',francesinha:'Francesinha',burger:'Hambúrguer',taco:'Tacos',
  frango:'Frango assado','café':'Café com pastel de nata',bacalhau:'Bacalhau à Braga',bife:'Bife à portuguesa'
};
export function menuItems(room){
  const q=room.style;
  const special=dishes[q.dish]?q.dish:null;
  const items=q.market?['fruit','lanche','picnic']:
    q.cafe||q.pastry?['espresso',special||'nata','toast']:['water',special||'daily','menu'];
  return items.map((dish,i)=>({dish,name:dishes[dish],cost:[1,3,6][i],duration:[60,180,360][i]}));
}
const button=(key,text,glyph)=>'<button data-action="'+key+'" class="action">'+icon(glyph,17)+esc(text)+'</button>';
export function nextCustomer(from,places,count){
  const choices=places.filter(p=>!['via','island','stairs'].includes(p.id)&&p.id!==from.hub&&distance(p,from)>218)
    .sort((a,b)=>distance(a,from)-distance(b,from)).slice(0,14);
  return choices[((hash(Math.round(from.x),Math.round(from.z))>>>0)+count)%choices.length];
}
export class Visits{
  constructor(game){
    this.g=game;this.food=cityDirectory(game.w,game.places);
    this.activities=new Activities(this);
    this.walkInGym=this.food.stops.find(s=>s.walkInGym);
    this.seen=new Set(game.data.venues);
    this.room=null;this.near=null;this.player=null;this.preferred=null;
    this.nextDoor=0;
  }
  get active(){return !!this.room&&!this.room.studio}
  get station(){
    const room=this.g.w.nova?.gym,p=this.g.driver.p;
    if(!room||!this.walkInGym||p.level!==this.walkInGym.level)return null;
    return nearestMachine(room,room.studio.local(p));
  }
  updateDoor(force=false){
    const g=this.g,d=g.driver;
    if(this.room||d.driving||d.ride||d.flying||g.football.active||g.jobs.locked){this.near=null;return}
    if(!force&&this.nextDoor>g.t)return;
    this.nextDoor=g.t+.098;
    const goal=g.jobs.target;
    if(goal?.business)this.preferred=goal.id;
    const stop=approach(g.w,this.food,d,this.preferred);
    if(stop?.walkInGym&&distance(d.p,stop)<2.9&&!this.seen.has(stop.source)){
      this.seen.add(stop.source);
      g.data.venues=Array.from(this.seen);
    }
    this.near=this.station&&!d.jump&&!d.support?this.walkInGym:stop?.walkInGym?null:stop;
    if(this.preferred){
      const p=this.food.byId.get(this.preferred);
      if(!p||distance(d.p,p)>15&&!goal?.business)this.preferred=null;
    }
  }
  get prompt(){
    const l=this.g.hud.lang;
    if(this.activities.work)return this.activities.prompt;
    if(!this.active){
      const v=this.near;
      if(v?.walkInGym)return this.station?l.text('Use')+' · '+l.text(this.station.name):null;
      if(!v)return null;
      if(v.inWorld){
        const label=this.atKiosk?'Order at kiosk':this.collecting?'Collect order':v.kind==='supermarket'?'Check out':'Order food';
        return l.text(label)+' · '+v.name;
      }
      if(this.food.doors.get(v.door).length>1&&this.preferred!==v.id)return 'Choose a shop';
      return l.text('Enter')+' · '+v.name;
    }
    if(this.stop.service)return this.activities.prompt;
    if(this.atCounter)return this.collecting?'Collect order':this.room.style.market?'Check out':'Order food';
    if(this.atKiosk)return 'Order at kiosk';
    if(this.atDoor)return 'Exit to street';
    return null;
  }
  get orderStop(){return this.stop||(this.near?.inWorld?this.near:null)}
  get atCounter(){return this.active?distance(this.room.counter,this.player)<1.53:!!this.near?.inWorld&&!this.atKiosk}
  get atKiosk(){
    if(!this.active)return atOrderScreen(this.near,this.g.driver.p);
    // Screens face the entrance (+z). Allow approaching from either side.
    return this.room?.kiosks?.some(k=>this.player.z>=k.z&&distance(k,this.player)<1.53)??false;
  }
  get orderHint(){
    return this.room.kiosks.length&&!this.collecting?'Order at a kiosk near the entrance or at the counter.':
      'Follow the gold dot on the minimap to the counter.';
  }
  get collecting(){const job=this.g.jobs;return job.step?.kind==='counter'&&job.step.point.id===this.orderStop?.id}
  get atDoor(){return this.active&&distance(this.room.exit,this.player)<1.25}
  tryDoor(){
    this.updateDoor(true);
    if(!this.near)return false;
    const cluster=this.food.doors.get(this.near.door);
    if(cluster.length>1&&this.preferred!==this.near.id){
      this.cluster=cluster;this.g.open('tenant');
    }else this.enter(this.near);
    return true;
  }
  doorway(){
    const g=this.g,el=g.hud.el.subPane;
    const hub=this.cluster[0];
    el.innerHTML='<div class="single scroll tenantList"><div class="eyebrow">'+icon('food',17)+'Choose a business</div>'+
      '<h2>'+esc(g.byId[hub.hub]?.name||hub.street)+'</h2><div class="tenants">'+
      this.cluster.map((v,i)=>'<button class="row" data-action="tenant-'+i+'"><span class="rowIcon '+v.group+'">'+icon(v.group,17)+'</span><span><b>'+esc(v.name)+'</b><small>'+esc(v.category)+'</small></span><i>'+icon(this.seen.has(v.source)?'check':'chevron',15)+'</i></button>').join('')+
      '</div><div class="actions">'+button('resume','Back outside','leftTurn')+'</div></div>';
    g.hud.lang.apply(el);
  }
  counter(){
    const g=this.g,el=g.hud.el.counterPane,s=this.orderStop;
    const style=this.room?.style??design(s);
    const kiosk=this.atKiosk,{base,accent,ink}=style;
    for(const [key,color] of Object.entries({brand:base,accent,lettering:ink})){
      el.style.setProperty('--'+key,'#'+color.toString(16).padStart(6,'0'));
    }
    const free=g.data.refreshments%6===0;
    this.items=menuItems({style});
    const list=this.items.map(({dish,name,cost,duration},i)=>{
      const available=free||cost<=g.data.cash;
      return '<button class="dish" '+(available?'':'disabled')+' data-action="buy-'+i+'">'+
        '<img src="'+dishImage(dish)+'" alt="" draggable="false"><b>'+esc(name)+'</b>'+
        '<small>'+icon('run',16)+'<span>Sprint 15% faster for</span> '+asTime(duration)+'</small>'+
        '<span class="dishPrice"><span>'+(available?(style.market?'Buy':'Order'):'Not enough cash')+'</span>'+
        '<strong>'+(free?'Free':money(cost))+'</strong></span></button>';
    }).join('');
    let work='';
    this.customer=null;
    if(!kiosk&&!g.jobs.locked&&g.data.stage===0){
      const customer=this.customer=nextCustomer(s,g.places,g.data.done.takeaway||0);
      const offer=delivery(s,customer);
      const reward=basePay(offer,g.data);
      work='<div class="deliveryOffer">'+icon('bag',25)+'<div><b>Delivery available</b>'+
        '<div>'+esc(customer.name)+' · '+metres(distance(s,customer))+' · <strong>'+money(reward)+'</strong></div>'+
        (g.jobs.active?'<small>Replaces the current job.</small>':'')+'</div>'+
        button('acceptOrder','Accept delivery','arrow')+'</div>';
    }
    el.innerHTML='<div class="scroll orderSheet"><div class="orderSign"><header><span title="Current balance">'+money(g.data.cash)+'</span>'+
      '<b>'+icon(s.group,16)+(kiosk?'Self-service kiosk':esc(s.category))+'</b></header><h2 id="counterName">'+esc(s.name)+'</h2></div>'+
      (free?'<div class="onHouse">'+(g.data.refreshments?'On the house':'First item on the house')+'</div>':'')+
      '<div class="dishList">'+list+'</div>'+work+
      '<footer><small>All items and prices are fictional.</small>'+(s.inWorld?button('resume','Back','leftTurn'):button('leaveShop','Exit to street','leftTurn'))+'</footer>'+
      '<button class="closeOrder" data-action="resume" aria-label="Close menu">'+icon('close',22)+'</button></div>';
    g.hud.lang.apply(el);
  }
  choose(cmd){
    const g=this.g;
    if(this.activities.choose(cmd))return true;
    if(cmd.startsWith('tenant-')&&g.hud.screen==='tenant'){
      const v=this.cluster[Number(cmd.slice(7))];
      if(v&&distance(v,g.driver.p)<5.55){g.resume();this.enter(v)}
      return true;
    }
    if(g.hud.screen!=='counter'||!(this.atCounter||this.atKiosk))return false;
    if(cmd.startsWith('buy-')){
      const item=this.items[Number(cmd.slice(4))];
      if(!item)return true;
      const price=g.data.refreshments%6===0?0:item.cost;
      if(!spend(g.data,price))return true;
      g.data.refreshments++;
      g.data.energy=Math.min(480,g.data.energy+item.duration);
      g.resume();g.audio.cue('step');
      g.say(this.orderStop.group,item.name,g.hud.lang.text('Sprint boost')+' · '+asTime(g.data.energy));
      return true;
    }
    if(cmd==='acceptOrder'&&this.atCounter){
      if(this.customer&&g.jobs.order(this.orderStop,this.customer)){
        g.resume();this.leave();
      }
      return true;
    }
    if(cmd==='leaveShop'){g.resume();this.leave();return true}
    return false;
  }
  enter(stop,stored=null){
    if(!stop||stop.kind==='fuel'||this.room||this.g.driver.driving)return;
    const g=this.g,d=g.driver;
    if(stop.walkInGym){
      if(stored||!this.station)return;
      this.room=g.w.nova.gym;
      this.stop=stop;
      this.player=this.room.studio.local(d.p);
      this.outside={yaw:d.yaw,pitch:d.pitch,mode:d.mode,zoom:d.zoom};
      d.vx=d.vz=d.p.v=0;
      this.near=null;
      this.activities.interact();
      return;
    }
    if(stop.inWorld){
      if(stored||approach(g.w,this.food,d,stop.id)!==stop)return;
      this.near=stop;
      this.seen.add(stop.source);g.data.venues=Array.from(this.seen);
      if(this.atCounter&&this.collecting){g.jobs.pin=null;g.jobs.advance()}
      else g.open('counter');
      return;
    }
    this.stop=stop;
    this.outside={yaw:d.yaw,pitch:d.pitch,mode:d.mode,zoom:d.zoom};
    this.near=null;this.preferred=null;
    const Room=stop.kind==='gym'?Gym:stop.kind==='hotel'?Hotel:Interior;
    this.room=new Room(g.mat,stop);
    this.activities.bed=null;
    this.player={...this.room.spawn,v:0,jump:0};
    this.vx=this.vz=this.vy=0;
    d.vx=d.vz=d.vy=d.jump=0;d.support=null;d.p.v=0;d.climb=null;d.camGrace=0;d.top=null;
    this.room.scene.add(d.walker.root);
    if(stored&&[stored.x,stored.z,stored.a].every(Number.isFinite)){
      Object.assign(this.player,this.room.move(stored.x,stored.z,0,0),{a:stored.a});
    }
    d.yaw=this.player.a;d.pitch=-.121;d.mode=0;d.zoom=1;
    this.update(0,{},true);
    if(!this.seen.has(stop.source)){
      this.seen.add(stop.source);g.data.venues=Array.from(this.seen);
    }
    g.input.clear();g.hud.refresh();g.hud.lastRoad=0;
    g.say(stop.group,stop.name,stop.service?this.activities.detail:this.orderHint);
    if(!stored){g.audio.cue('door');g.save()}
  }
  leave(silent=false){
    if(!this.room)return;
    const g=this.g,d=g.driver,p=d.p;
    this.activities.end(true);
    g.scene.add(d.walker.root);
    if(!this.room.studio)this.room.dispose();
    this.room=this.player=this.stop=null;
    Object.assign(d,this.outside);
    d.walker.root.visible=true;d.walker.place(p.x,p.y,p.z,p.a);
    d.walker.pose(0,0);d.updateCamera(0,{},true);
    g.input.clear();g.hud.refresh();this.updateDoor(true);g.hud.radar.next=0;
    if(!silent){g.audio.cue('door');g.save()}
  }
  command(cmd){
    const g=this.g,d=g.driver;
    switch(cmd){
      case 'vehicle':
        if(this.activities.work)this.activities.end();else this.leave();break;
      case 'use':case 'context':
        if(this.stop.service){
          if(!this.activities.interact()){
            if(this.atDoor)this.leave();
            else g.say(this.stop.group,this.stop.name,this.activities.detail);
          }
          break;
        }
        if(this.atCounter&&this.collecting){g.jobs.pin=null;g.jobs.advance();this.leave()}
        else if(this.atCounter||this.atKiosk)g.open('counter');
        else if(this.atDoor)this.leave();
        else g.say(this.stop.group,this.stop.name,this.orderHint);
        break;
      case 'camera':
        const mode=d.mode===1?0:1;
        if(this.activities.work)this.activities.view(mode);
        else{d.mode=mode;d.pitch=mode===1?0:-.121}
        this.update(0,{},true);break;
      case 'lookback':d.yaw+=Math.PI;break;
      case 'recover':
        if(this.room.studio){this.leave(true);break}
        this.activities.end(true);g.hud.renderHints();
        this.player={...this.room.spawn,v:0,jump:0};
        d.yaw=this.player.a;d.pitch=-.121;
        this.vx=this.vz=this.vy=0;this.update(0,{},true);break;
      case 'jump':g.input.bufferJump=true;break;
      case 'home':case 'postcard':return false;
    }
    return true;
  }
  update(dt,input,snap=false){
    const g=this.g,d=g.driver,p=this.player,r=this.room;
    if(input.pan||input.tilt)d.look((input.pan||0)*dt*2.35,-(input.tilt||0)*dt*1.43);
    if(this.activities.work){this.activities.update(dt,input,snap);return}
    const up=(input.forward||0)-(input.back||0),right=input.turn||0;
    const dir=d.yaw+Math.atan2(right,up);
    const speed=(input.sprint?4.7:2.315)*Math.min(1,Math.hypot(up,right));
    this.vx=damp(this.vx,speed*Math.sin(dir),15,dt);this.vz=damp(this.vz,-speed*Math.cos(dir),15,dt);
    if(speed>.1)p.a=angDamp(p.a,dir,16,dt);
    if(input.jump&&!p.jump){this.vy=4.733;g.audio.cue('foot')}
    if(p.jump||this.vy>0){
      this.vy-=15.61*dt;p.jump=Math.max(0,p.jump+this.vy*dt);
      if(!p.jump){this.vy=0;g.audio.cue('land')}
    }
    const next=r.move(p.x,p.z,this.vx*dt,this.vz*dt);
    p.v=dt?distance(next,p)/dt:0;p.x=next.x;p.z=next.z;
    d.walker.place(p.x,0,p.z,p.a);d.walker.pose(dt,p.v,p.jump>.01,p.jump);
    if(d.walker.footfall&&!p.jump)g.audio.cue('foot',p.v);
    d.walker.root.visible=r.camera(g.camera,p,d.yaw,d.pitch,d.mode,d.zoom,dt,snap);
    r.update(dt,p);
  }
}
