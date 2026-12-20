import {clamp,inside,smoothstep,rng} from '../core/math.js';
import {SETTS,GRAVEL,PATH,WOOD,PAVEMENT,PRECINCT,SQUARE,STEPS,KERB} from '../world/paving.js';
import {RIVER,CREEK} from '../world/hydrology.js';
import {sheltered,GARAGE} from '../world/sites/minhocenter.js';
import soundSites from './soundSites.json' with {type:'json'};

const {bumps,sites}=soundSites;

const bells=[[-201,10],[3984,-523],[4609,906],[126,-165],[135,112],[-294,-225],[313,-666]];
const fountains=[[159,-155],[-75,-152],[-112,-79],[-236,-122],[3856,-503]];
const stone=new Set([SETTS,PAVEMENT,PRECINCT,SQUARE,STEPS,KERB]);
const near=(x,z,points,r)=>{
  let d=r*r;
  for(const [a,b] of points)d=Math.min(d,(a-x)**2+(b-z)**2);
  return 1-Math.sqrt(d)/r;
};

export function ground(w,x,z,insideRoom=false){
  if(insideRoom)return 'indoor';
  const type=w.paving?.typeAt(x,z)??-1;
  if(type===WOOD)return 'indoor';
  if(stone.has(type))return 'stone';
  if(type===GRAVEL||type===PATH)return 'gravel';
  if(type<0&&w.areas?.query(x,z,0).some(a=>[2,3,4,7].includes(a.kind)&&inside(x,z,a.rings)))return 'grass';
  return 'asphalt';
}

export function surroundings(w,p){
  const {x,z,level}=p,braga=w.region==='braga';
  const cover=sheltered(w,p),tunnel=level!=null&&!!w.infra?.pick(x,z,level)?.s.bore;
  const garage=cover&&level===GARAGE;
  const major=w.nearestRoad(x,z,{maxKind:2,limit:105});
  const local=w.nearestRoad(x,z,{maxKind:4,limit:32});
  let trees=0,water=0,stream=0,cafe=0,shop=0;
  let fountainAt,streamAt,cafeAt;
  function fountain(fx,fz){
    const gain=1-Math.hypot(fx-x,fz-z)/32;
    if(gain>water){water=gain;fountainAt=[fx,fz]}
  }
  if(braga)for(const [fx,fz] of fountains)fountain(fx,fz);
  for(const point of w.points.query(x,z,28)){
    const gain=Math.max(0,1-Math.hypot(point.x-x,point.z-z)/28);
    if(point.kind<=1)trees+=gain*.4;
    if(point.kind===8)fountain(point.x,point.z);
  }
  for(const a of w.areas.query(x,z,24)){
    if(a.kind===9)fountain((a.minX+a.maxX)/2,(a.minZ+a.maxZ)/2);
    if((a.kind===2||a.kind===3)&&inside(x,z,a.rings))trees=Math.max(trees,.64);
  }
  // Sample both banks, excluding swimming pools and ornamental basins.
  for(const r of [0,5,12,20]){
    for(let i=0;i<(r?8:1);i++){
      const sx=x+r*Math.cos(i*Math.PI/4),sz=z+r*Math.sin(i*Math.PI/4);
      const kind=w.hydro?.at(sx,sz)?.kind;
      if(kind===RIVER||kind===CREEK){stream=1-r/25;streamAt=[sx,sz];break}
    }
    if(stream)break;
  }
  for(const b of w.businesses||[]){
    if(['bragaparque','nova','minho'].includes(b.hub)||Math.abs(b.x-x)>30||Math.abs(b.z-z)>30)continue;
    const gain=Math.max(0,1-Math.hypot(b.x-x,b.z-z)/30);
    shop=Math.max(shop,gain);
    if(gain>cafe&&['cafe','restaurant','pastry','bakery'].includes(b.kind)){cafe=gain;cafeAt=[b.x,b.z]}
  }
  return {tunnel,garage,cover,water,stream,cafe,shop,fountainAt,streamAt,cafeAt,trees:Math.min(trees,1),
    highway:major?1-major.dist/105:0,residential:local?.road.kind===3,
    church:braga?near(x,z,bells,310):0,works:braga?near(x,z,sites,75):0};
}

export class CityAudio{
  constructor(c,output,master){
    this.c=c;this.output=output;this.samples=new Map();this.loops=new Map();
    this.rand=rng(731);this.timers=new Map();this.cars=new WeakMap();
    this.outside=c.createBiquadFilter();this.outside.frequency.value=18000;
    this.outside.connect(output);
    // A short diffuse reflection tail for enclosed concrete spaces. The radio
    // and menu stay on the dry master bus.
    const reverb=c.createConvolver(),ir=c.createBuffer(2,Math.floor(c.sampleRate*.82),c.sampleRate);
    for(let i=0;i<2;i++){
      const channel=ir.getChannelData(i);
      for(let j=0;j<channel.length;j++)channel[j]=(this.rand()*2-1)*(1-j/channel.length)**3;
    }
    reverb.buffer=ir;this.send=c.createGain();this.send.gain.value=0;
    output.connect(this.send).connect(reverb).connect(master);
    this.ready=Promise.all(Object.entries(BRAGA_CITY_AUDIO).map(async([name,data])=>{
      const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
      this.samples.set(name,await c.decodeAudioData(bytes.buffer));
    })).catch(e=>console.warn('City sound unavailable',e));
  }
  play(name,gain,pan=0,rate=1,external=true){
    const buffer=this.samples.get(name);
    if(!buffer||gain<=0)return false;
    const c=this.c,s=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner();
    s.buffer=buffer;s.playbackRate.value=rate;g.gain.value=gain;p.pan.value=pan;
    s.connect(g).connect(p).connect(external?this.outside:this.output);s.start();
    return true;
  }
  loop(name,gain,external=true,rate=1,pan=0){
    const c=this.c,t=c.currentTime;
    let voice=this.loops.get(name);
    if(!voice){
      if(!this.samples.has(name)||gain<=0)return;
      const s=c.createBufferSource(),g=c.createGain();
      s.buffer=this.samples.get(name);s.loop=true;g.gain.value=0;
      const stereo=c.createStereoPanner();
      s.connect(g).connect(stereo).connect(external?this.outside:this.output);s.start();
      voice={s,g,stereo};this.loops.set(name,voice);
    }
    if(gain===0&&voice.g.gain.value<.0001){
      voice.s.stop();this.loops.delete(name);return;
    }
    voice.stereo.pan.setTargetAtTime(pan,t,.15);
    voice.g.gain.setTargetAtTime(gain,t,.22);
    voice.s.playbackRate.setTargetAtTime(rate,t,.14);
  }
  step(surface,level,pan=0,external=false){
    return this.play(surface+Math.floor(this.rand()*4),level,pan,.94+this.rand()*.12,external);
  }
  vehicle(v,d,pan,t){
    const old=this.cars.get(v);
    const last=old||{};
    const previous=last.speed,elapsed=t-last.t;
    last.speed=v.speed;last.t=t;
    if(!old)this.cars.set(v,last);
    if(!old||elapsed>.5||d>36||v.spec.bus)return;
    const gain=(1-d/36)**2;
    if(previous<2&&v.speed>=2&&t>=(this.accelAt||0)){
      this.accelAt=t+4;this.play('engine',.24*gain,pan,.9+.2*this.rand());
    }
    if(previous>2&&v.speed<=2&&v.braking&&this.rand()<.23&&t>=(this.brakeAt||0)){
      this.brakeAt=t+9;this.play('brake',.09*gain,pan);
    }
    if(v.stuck>3&&v.stuck<3.5&&!v.speed&&t>=(this.hornAt||0)){
      this.hornAt=t+35+this.rand()*55;
      if(this.rand()<.2)this.play('horn',.12*gain,pan);
    }
  }
  occasional(key,weight,interval,names,gain,t,pan){
    if(!weight)return;
    const due=this.timers.get(key);
    if(due===undefined||t>=due){
      this.timers.set(key,t+interval*(.55+this.rand()));
      if(due!==undefined)this.play(names[Math.floor(this.rand()*names.length)],gain*weight,pan??(this.rand()*1.4-.7),.94+this.rand()*.12);
    }
  }
  update(game,t){
    const {driver,w,weather,data}=game,p=driver.position,{x,z}=p;
    const room=!!game.visits.room,car=driver.driving&&!p.spec.bike&&!p.spec.flight;
    if(this.world!==w||!this.env||t>=this.refresh||Math.hypot(x-this.x,z-this.z)>5||p.level!==this.level){
      this.world=w;this.env=surroundings(w,p);this.refresh=t+.25;
      this.x=x;this.z=z;this.level=p.level;
    }
    const a=this.env,covered=a.cover||a.tunnel||room,open=covered?0:1-smoothstep(8,70,p.agl||0);
    const right=game.camera.matrixWorld.elements;
    const pan=point=>{
      if(!point)return 0;
      const dx=point[0]-x,dz=point[1]-z;
      return clamp((right[0]*dx+right[2]*dz)/Math.hypot(dx,dz,6),-.78,.78);
    };
    const hour=data.clock/60,day=smoothstep(5,9,hour)*(1-smoothstep(18,23.5,hour));
    const dining=smoothstep(6,9,hour)*(1-smoothstep(22,24,hour));
    const rain=weather?.rain||0;
    this.outside.frequency.setTargetAtTime(car?950:covered?600:18000,t,.14);
    this.send.gain.setTargetAtTime((a.tunnel||a.garage) ? .37 : 0,t,.11);
    this.surface=a.tunnel||a.garage?'asphalt':ground(w,x,z,room||a.cover);
    const speed=driver.driving&&!p.spec.flight?Math.abs(p.speed):0;
    const rough=this.surface==='gravel'||this.surface==='grass'||this.surface==='stone';
    this.loop('cabin',car?Math.min(.17,speed*.012):0,false,clamp(.65+speed*.024,.65,1.35));
    this.loop('roll',rough?Math.min(.23,speed*.017):0,false,clamp(.53+speed*.04,.55,1.7));
    if(car&&speed>2&&w.region==='braga'&&!covered){
      const onBump=near(x,z,bumps,4)>0;
      if((onBump&&!this.onBump||rough&&!this.rough)&&t>=(this.bumpAt||0)){
        this.play('suspension',Math.min(.38,speed*.033),0,.94+this.rand()*.12,false);this.bumpAt=t+.65;
      }
      this.onBump=onBump;
    }
    this.rough=rough;
    const outdoor=open*(car?.43:1);
    this.loop('highway',a.highway*outdoor*(.018+.099*day));
    this.loop('fountain',a.water*outdoor*.29,true,1,pan(a.fountainAt));
    this.loop('brook',a.stream*outdoor*.23,true,1,pan(a.streamAt));
    this.loop('leaves',a.trees*outdoor*(.072+.035*Math.sin(t*.39)+.062*rain));
    this.loop('rain',open*rain*(car?.045:.24));
    this.loop('glass',car?open*rain*.24:0,false);
    this.loop('roof',rain*(room?.075:car?open*.14:0),false);
    let crowd=0;
    if(!room)for(const v of game.traffic.people)if(v.root.visible)
      crowd+=Math.max(0,1-Math.hypot(v.x-x,v.z-z,v.root.position.y-p.y)/24);
    this.loop('crowd',clamp((crowd-1)/4,0,1)*(.024+.12*dining)*(car?.4:1));
    this.occasional('cafe',a.cafe*outdoor*dining, hour>=18?6:9,['cafe','cup','chair'],.19,t,pan(a.cafeAt));
    this.occasional('delivery',hour>=6&&hour<10?a.shop*outdoor:0,32,['delivery'],.15,t);
    this.occasional('dog',a.residential?outdoor:0,85,['dog'],.056,t);
    this.occasional('works',hour>=8&&hour<18?a.works*outdoor:0,16,['drill','hammer'],.12,t);
    const h=Math.floor(hour);
    if(h!==this.hour&&h>=8&&h<=20&&data.clock%60<.1&&this.hour!==undefined)
      this.play('bell',a.church*outdoor*.17);
    this.hour=h;
  }
}
