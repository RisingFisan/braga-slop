import {Gym} from './gyms.js';
import {Hotel} from './hotels.js';
import {Activities} from './activities.js';
import {Interior} from './interiors.js';
import {cityDirectory,approach} from './food.js';
import {delivery,asTime} from './jobs.js';
import {damp,angDamp,distance,metres,money,hash,clamp} from './math.js';
import {icon,esc} from './icons.js';

// A menu for play, with a choice of quick and longer sprint bonuses. The
// room's display case and cooking station use the same local specialities.
const specials={
  massa:'Massa salteada',almôndegas:'Almôndegas',sopa:'Sopa do dia',salada:'Salada de verão',sandes:'Sandes mista',
  gelado:'Gelado artesanal', 'tíbias':'Tíbia de Braga',frigideira:'Frigideira',nata:'Pastel de nata',
  sushi:'Sushi',pizza:'Pizza margherita',francesinha:'Francesinha',burger:'Hambúrguer',taco:'Tacos',
  frango:'Frango assado','café':'Café com pastel de nata',bacalhau:'Bacalhau à Braga',bife:'Bife à portuguesa'
};
export function menuItems(room){
  const q=room.style;
  const items=q.market?['Fruta da época','Lanche','Cesto de piquenique']:
    q.cafe||q.pastry?['Café',specials[q.dish]||'Pastel de nata','Meia de leite e torrada']:
      ['Água fresca',specials[q.dish]||'Prato do dia','Menu do dia'];
  return items.map((name,i)=>({name,cost:[1,3,6][i],duration:[60,180,360][i]}));
}
const button=(key,text,glyph,accent=false)=>'<button data-action="'+key+'" class="action'+(accent?' strong':'')+'">'+icon(glyph,17)+esc(text)+'</button>';
export function nextCustomer(from,places,count){
  const choices=places.filter(p=>!['via','island','stairs'].includes(p.id)&&p.id!==from.hub&&distance(p,from)>218)
    .sort((a,b)=>distance(a,from)-distance(b,from)).slice(0,14);
  return choices[((hash(Math.round(from.x),Math.round(from.z))>>>0)+count)%choices.length];
}
export class Visits{
  constructor(game){
    this.g=game;this.food=cityDirectory(game.w,game.places);
    this.activities=new Activities(this);
    this.seen=new Set(game.data.venues);
    this.room=null;this.near=null;this.player=null;this.preferred=null;
    this.nextDoor=0;this.nextStep=0;
  }
  get active(){return !!this.room}
  updateDoor(force=false){
    const g=this.g,d=g.driver;
    if(this.active||d.driving||d.ride||d.flying||g.football.active||g.jobs.locked){this.near=null;return}
    if(!force&&this.nextDoor>g.t)return;
    this.nextDoor=g.t+.098;
    const goal=g.jobs.target;
    if(goal?.business)this.preferred=goal.id;
    this.near=approach(g.w,this.food,d,this.preferred);
    if(this.preferred){
      const p=this.food.byId.get(this.preferred);
      if(!p||distance(d.p,p)>15&&!goal?.business)this.preferred=null;
    }
  }
  get prompt(){
    const l=this.g.hud.lang;
    if(!this.active){
      const v=this.near;
      if(!v)return null;
      if(this.food.doors.get(v.door).length>1&&this.preferred!==v.id)return 'Choose a shop';
      return l.text('Enter')+' · '+v.name;
    }
    if(this.stop.service)return this.activities.prompt;
    if(this.atCounter)return this.collecting?'Collect order':this.room.style.market?'Check out':'Order food';
    if(this.atDoor)return 'Exit to street';
    return null;
  }
  get atCounter(){return this.active&&distance(this.room.counter,this.player)<1.53}
  get collecting(){const job=this.g.jobs;return job.step?.kind==='counter'&&job.step.point.id===this.stop?.id}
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
    const g=this.g,el=g.hud.el.subPane,s=this.stop,l=g.hud.lang;
    const free=g.data.refreshments%6===0;
    this.items=menuItems(this.room);
    let list=this.items.map(({name,cost,duration},i)=>
      '<button class="row" '+(free||cost<=g.data.cash?'':'disabled')+' data-action="buy-'+i+'"><span class="rowIcon '+s.group+'">'+icon(s.group,17)+'</span>'+
      '<span><b>'+esc(name)+'</b><small>'+esc(l.text('Sprint 15% faster for'))+' '+asTime(duration)+'</small></span>'+
      '<i>'+(free?l.text('Free'):money(cost))+'</i></button>').join('');
    let work='';
    if(!g.jobs.locked&&g.data.stage===0){
      const customer=this.customer=nextCustomer(s,g.places,g.data.done.takeaway||0);
      const offer=delivery(s,customer);
      const reward=g.data.done.takeaway?Math.round(offer.pay*.6):offer.pay;
      work='<div class="deliveryOffer"><div class="eyebrow">'+icon('bag',18)+'Delivery available</div>'+
        '<h3>'+esc(customer.name)+'</h3><p>'+metres(distance(s,customer))+' &nbsp; · &nbsp; <b>'+money(reward)+'</b></p>'+
        button('acceptOrder','Accept delivery','arrow',true)+(g.jobs.active?'<small>Replaces the current job.</small>':'')+'</div>';
    }
    el.innerHTML='<div class="single scroll storeMenu"><div class="eyebrow">'+icon(s.group,17)+esc(s.category)+'</div><h2>'+esc(s.name)+'</h2>'+
      '<div class="offerGrid"><div><div class="offerLead"><h3>'+(free?(g.data.refreshments?'On the house':'First item on the house'):'Your order')+'</h3>'+
      '<span>'+money(g.data.cash)+'</span></div>'+list+
      '<small>All items and prices are fictional.</small></div>'+work+'</div>'+
      '<div class="actions">'+button('resume','Resume','play')+button('leaveShop','Exit to street','leftTurn')+'</div></div>';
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
    if(g.hud.screen!=='counter'||!this.atCounter)return false;
    if(cmd.startsWith('buy-')){
      const item=this.items[Number(cmd.slice(4))];
      if(!item)return true;
      const price=g.data.refreshments%6===0?0:item.cost;
      if(g.data.cash<price)return true;
      g.data.cash-=price;g.data.refreshments++;
      g.data.energy=Math.min(480,g.data.energy+item.duration);
      g.resume();g.audio.cue('step');
      g.say(this.stop.group,item.name,g.hud.lang.text('Sprint boost')+' · '+asTime(g.data.energy));
      return true;
    }
    if(cmd==='acceptOrder'){
      if(this.customer&&g.jobs.order(this.stop,this.customer)){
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
    this.stop=stop;
    this.outside={yaw:d.yaw,pitch:d.pitch,mode:d.mode,zoom:d.zoom};
    this.near=null;this.preferred=null;
    const Room=stop.kind==='gym'?Gym:stop.kind==='hotel'?Hotel:Interior;
    this.room=new Room(g.mat,stop);
    this.activities.bed=null;
    this.player={...this.room.spawn,v:0,jump:0};
    this.vx=this.vz=this.vy=0;
    d.vx=d.vz=d.vy=d.jump=0;d.support=null;d.p.v=0;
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
    g.say(stop.group,stop.name,stop.service?this.activities.detail:'Follow the gold dot on the minimap to the counter.');
    if(!stored){g.audio.cue('door');g.save()}
  }
  leave(silent=false){
    if(!this.room)return;
    const g=this.g,d=g.driver,p=d.p;
    this.activities.end(true);
    g.scene.add(d.walker.root);
    this.room.dispose();this.room=this.player=this.stop=null;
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
        if(this.atCounter){
          if(this.collecting){g.jobs.pin=null;g.jobs.advance();this.leave()}
          else g.open('counter');
        }else if(this.atDoor)this.leave();
        else g.say(this.stop.group,this.stop.name,'Follow the gold dot on the minimap to the counter.');
        break;
      case 'camera':
        if(this.activities.work)this.activities.view((d.mode+1)%3);
        else{d.mode=(d.mode+1)%3;d.pitch=d.mode===1?0:-.121}
        this.update(0,{},true);break;
      case 'lookback':d.yaw+=Math.PI;break;
      case 'recover':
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
    if(p.v>.7&&!p.jump&&g.t>this.nextStep){
      g.audio.cue('foot',p.v);this.nextStep=g.t+(p.v>3?.273:.378);
    }
    d.walker.place(p.x,0,p.z,p.a);d.walker.pose(dt,p.v,p.jump>.01,p.jump);
    d.walker.root.visible=r.camera(g.camera,p,d.yaw,d.pitch,d.mode,d.zoom,dt,snap);
    r.update(dt,p);
  }
}
