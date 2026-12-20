import {TAU,clamp,damp,distance} from '../core/math.js';
import {clockText} from '../core/daytime.js';
import {icon,esc} from '../ui/icons.js';

const sets={
  treadmill:{goal:100,pace:7.6,turn:1.689,unit:'m'},
  bike:{goal:200,pace:14.2,turn:1.918,unit:'m'},
  rower:{goal:10,pace:.684,turn:.684,unit:'strokes'},
  press:{goal:8,pace:.6,turn:.6,unit:'reps'}
};
const times=[
  ['Morning',480,'sun'],['Afternoon',900,'sun'],['Evening',1260,'moon']
];
const action=(cmd,text,glyph)=>'<button class="action" data-action="'+cmd+'">'+icon(glyph,16)+esc(text)+'</button>';
export function nearestMachine(room,player){
  if(!room.machines)return null;
  let m=null,range=1.644;
  for(const s of room.machines){
    const d=distance(s,player);
    if(d<range){range=d;m=s}
  }
  return m;
}
export function nearBed(room,player){
  return room.rooms?.find(s=>distance(s,player)<1.618)||null;
}

export class Activities{
  constructor(visit){
    this.v=visit;this.g=visit.g;
    this.work=null;this.bed=null;
  }
  get goal(){
    const {room,stop}=this.v;
    const stay=this.g.data.hotel;
    if(stay?.id===stop?.id)return room.rooms?.[stay.room-1];
    return null;
  }
  get prompt(){
    const {room,player}=this.v,l=this.g.hud.lang;
    if(room.machines){
      const m=nearestMachine(room,player);
      if(this.work)return this.work.done?'Step away':this.work.reps?'One rep':'Change pace';
      if(m)return l.text('Use')+' · '+l.text(m.name);
    }else if(room.rooms){
      if(this.v.atCounter)return this.goal?'Choose a room':'Check in';
      const bed=nearBed(room,player);
      if(bed)return l.text('Rest')+' · '+bed.name;
    }
    return this.v.atDoor?'Exit to street':null;
  }
  get detail(){
    const {room}=this.v;
    if(room.machines)return 'Walk up to one of the four machines and press E.';
    if(this.goal)return 'Follow the gold route to your room.';
    return 'Visit reception or walk around the desk to the rooms.';
  }
  // Waypoints are on walkable floor around the reception desk. The hotel
  // never locks another door if the guest wants to visit a different room.
  route(){
    const r=this.goal,p=this.v.player;
    if(!r)return null;
    const side=r.number===3?1:-1;
    const points=[];
    if(p.z>1.17){
      if(p.z>3.78&&Math.abs(p.x)<4.03)points.push({x:side*4.095,z:4.198});
      points.push({x:side*4.777,z:3.794},{x:side*4.824,z:.501});
    }
    if(p.z> -1.571||p.x<r.left||p.x>r.right){
      points.push({x:r.door.x,z:-.161},{x:r.door.x,z:-3.491});
    }
    points.push({x:r.door.x,z:-5.824},r);
    return points;
  }
  menu(){
    const g=this.g,v=this.v,l=g.hud.lang,el=g.hud.el.subPane;
    const listing=this.bed?times.map(([name,time,glyph])=>{
      const duration=(time-Math.floor(g.data.clock)+1440)%1440||1440;
      return '<button class="row" data-action="rest-'+time+'"><span class="rowIcon hotel">'+icon(glyph,21)+'</span><span><b>'+
        esc(l.text(name))+' · '+clockText(time)+'</b><small>'+esc(l.text('Full sprint boost'))+'</small></span><i>+'+clockText(duration)+'</i></button>';
    }):v.room.rooms.map((r)=>{
      return '<button class="row" data-action="room-'+r.number+'"><span class="rowIcon" style="background:#'+r.color.toString(16).padStart(6,'0')+';color:white">'+
        r.number+'</span><span><b>'+esc(r.name)+'</b><small>'+esc(l.text(r.type))+'</small></span><i>'+icon(r===this.goal?'check':'chevron',16)+'</i></button>';
    });
    el.innerHTML='<div class="single scroll stayMenu"><div class="eyebrow">'+icon('hotel',19)+esc(v.stop.name)+'</div><h2>'+
      (this.bed?esc(this.bed.name):'Reception')+'</h2><p>'+(this.bed?'Choose when to wake up.':'Choose your room. You can explore all three rooms at no charge.')+'</p>'+
      '<div class="stayRows">'+listing.join('')+'</div><div class="actions">'+action('resume','Back','leftTurn')+action('leaveShop','Exit to street','turn')+'</div></div>';
    l.apply(el);
  }
  choose(cmd){
    const g=this.g,v=this.v;
    if(g.hud.screen!=='stay')return false;
    if(cmd==='leaveShop'){g.resume();v.leave();return true}
    if(cmd.startsWith('room-')&&v.atCounter){
      const r=v.room.rooms[Number(cmd.slice(5))-1];if(!r)return true;
      g.data.hotel={id:v.stop.id,room:r.number};
      g.resume();g.audio.cue('door');
      g.say('hotel',r.number+' · '+r.name,this.detail);
      return true;
    }
    if(cmd.startsWith('rest-')&&this.bed&&nearBed(v.room,v.player)===this.bed){
      const time=Number(cmd.slice(5));
      if(!times.some(t=>t[1]===time))return true;
      g.data.clock=time;g.data.stays++;g.data.energy=480;
      g.data.hotel={id:v.stop.id,room:this.bed.number};
      g.resume();g.audio.cue('bell');
      g.hud.el.play.animate?.([{opacity:0},{opacity:1}],{duration:725,easing:'ease-out'});
      g.say('hotel',clockText(time)+' · '+this.bed.name,'Rested · Sprint boost 8:00');
      return true;
    }
    return false;
  }
  interact(){
    const v=this.v,g=this.g,p=v.player,room=v.room;
    if(room.machines){
      if(this.work){
        if(this.work.done)this.end();
        else if(this.work.reps)this.work.pending=Math.min(2,this.work.pending+1);
        else this.work.cruise=!this.work.cruise;
        return true;
      }
      const m=nearestMachine(room,p);
      if(!m)return false;
      const d=g.driver,plan=sets[m.id],reps=plan.unit!=='m';
      this.work={m,plan,reps,cruise:!reps,pending:reps?1:0,velocity:0,total:0,phase:0,seconds:0,done:false};
      v.vx=v.vz=v.vy=0;g.input.clear();
      this.view(d.mode);
      this.update(0,{},true);g.hud.refresh();g.audio.cue('click');
      g.say('gym',m.name,reps?'Tap E for one rep or hold Space for a set.':'Hold W to speed up or S to slow down.');
      return true;
    }
    if(room.rooms){
      this.bed=nearBed(room,p);
      if(this.bed||v.atCounter){g.open('stay');return true}
    }
    return false;
  }
  view(mode){
    const d=this.g.driver,m=this.work.m;
    d.mode=mode;d.yaw=d.mode===1?m.a:m.yaw;d.pitch=d.mode===1?-.236:m.pitch;
  }
  end(silent=false){
    if(!this.work)return;
    const g=this.g,v=this.v,d=g.driver,m=this.work.m;
    v.room.exercise(null,d.walker,v.player,0,0,0);
    this.work=null;d.pitch=-.173;d.yaw=v.player.a;
    v.vx=v.vy=v.vz=0;d.walker.root.visible=true;
    if(v.room.studio&&!silent){
      v.leave(true);g.audio.cue('click');g.save();
      return;
    }
    if(!silent){g.input.clear();v.update(0,{},true);g.hud.refresh();g.audio.cue('click');g.save()}
  }
  get stats(){
    const q=this.work;if(!q)return '';
    const lang=this.g.hud.lang;
    return lang.text(q.m.name)+'   '+Math.floor(q.total)+' / '+q.plan.goal+' '+lang.text(q.plan.unit)+
      '   ·   '+(q.done?lang.text('Complete'):q.reps?q.seconds.toFixed(1)+' s':Math.round(q.velocity*q.plan.pace*3.6)+' km/h');
  }
  update(dt,input,snap=false){
    const g=this.g,d=g.driver,v=this.v,q=this.work;
    if(!q)return;
    const {plan,m,reps}=q;
    if(!q.done){
      const push=input.forward||input.brake||input.sprint||input.jump;
      let effort=reps?push||q.pending>0?1:0:input.back?.194:push?1:q.cruise?.639:0;
      if(reps&&input.jump)q.pending=Math.max(1,q.pending);
      if(reps&&!effort&&q.total%1>.00001)effort=1;
      q.velocity=reps?effort:damp(q.velocity,effort,3.719,dt);
      q.seconds+=dt;
      let total=Math.min(plan.goal,q.total+q.velocity*plan.pace*dt);
      if(reps&&Math.floor(q.total)<Math.floor(total)){
        q.pending=Math.max(0,q.pending-1);
        if(!push&&q.pending===0)total=Math.floor(total);
        g.audio.cue('step');
      }
      q.phase=TAU*total*plan.turn/plan.pace;
      q.total=total;
      if(total>=plan.goal){
        q.done=true;q.velocity=0;q.phase=0;
        const prior=g.data.sets[m.id];
        const best=Math.min(prior?.best||Infinity,q.seconds);
        g.data.sets[m.id]={count:(prior?.count||0)+1,best};
        g.data.energy=Math.min(480,g.data.energy+120);
        g.audio.cue('finish');g.save();
        g.say('gym',g.hud.lang.text('Set complete')+' · '+q.seconds.toFixed(1)+' s','Sprint boost +2:00');
      }
    }
    v.room.exercise(m,d.walker,v.player,dt,q.phase,q.velocity);
    d.walker.root.visible=v.room.camera(g.camera,v.player,d.yaw,d.pitch,d.mode,d.zoom,dt,snap);
    v.room.update(dt,v.player);
  }
}
