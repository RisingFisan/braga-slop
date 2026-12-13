import {changeBalance,credit} from './balance.js';
import {transitJob} from './transit.js';
import {flightTour,throughRing,riverRide} from './tours.js';
import {foodIndex} from './food.js';
import {penaltyField,fieldXY} from './pitches.js';
import {CircuitLap,raceway} from './circuit.js';
import {marketXY} from './market.js';
import {distance,heading,angDif,money} from './math.js';
import {findParking} from './drive.js';
import {RENDER_SCALES,graphicsDefaults} from './graphics.js';
import {WEATHER_ORDER} from './weather.js';
import {MODELS,gentleRide} from './vehicles.js';

const included=MODELS.flatMap((m,i)=>m.price===0?[i]:[]);
export const SAVE_KEY='braga.openCity.1';
export function profile(store,compact=false){
  const fresh={version:1,cash:0,runSpeed:1,vibration:true,done:{},best:{},visits:[],active:'courier',stage:0,elapsed:0,lapDistance:0,
    venues:[],refreshments:0,energy:0,order:null,hotel:null,stays:0,sets:{},tanks:{},refills:0,cars:[...included],model:0,paint:0,muted:false,...graphicsDefaults(compact),weather:'clear',traffic:true,clock:946,cycle:true,pins:true,km:0,language:'en',mouseLook:true,sensitivity:1};
  try{
    const s=JSON.parse(store?.getItem(SAVE_KEY));
    if(s&&s.version===1&&Array.isArray(s.visits)&&Array.isArray(s.cars)){
      const p={...fresh,...s};
      if(!changeBalance(p,s.cash))p.cash=fresh.cash;
      if(!Number.isInteger(p.model)||!MODELS[p.model])p.model=0;
      if(!Number.isInteger(p.paint)||p.paint<0||p.paint>=8)p.paint=0;
      if(!Number.isFinite(p.clock)||p.clock<0||p.clock>=1440)p.clock=fresh.clock;
      p.cars=[...new Set([...included,...p.cars.filter(i=>Number.isInteger(i)&&MODELS[i])])];
      if(!p.cars.includes(p.model))p.model=0;
      if(p.language!=='pt')p.language='en';
      p.mouseLook=p.mouseLook!==false;
      p.vibration=p.vibration!==false;
      p.low=p.low===true;
      p.shadows=s.shadows!==false;
      if(!WEATHER_ORDER.includes(p.weather))p.weather='clear';
      // Older saves used "low" alone to switch lighting effects off. Keep
      // that appearance until the player chooses a preset or changes it.
      p.effects=s.effects===undefined?!p.low:s.effects!==false;
      if(!RENDER_SCALES.includes(p.renderScale))p.renderScale=1;
      if(!Number.isFinite(p.runSpeed)||p.runSpeed<.5||p.runSpeed>8)p.runSpeed=1;
      if(!Array.isArray(p.venues))p.venues=[];
      if(!Number.isInteger(p.refreshments)||p.refreshments<0)p.refreshments=0;
      if(!Number.isFinite(p.energy)||p.energy<0||p.energy>480)p.energy=0;
      if(![.5,.75,1,1.3,1.65].includes(p.sensitivity))p.sensitivity=1;
      for(let k of ['cash','elapsed','lapDistance'])if(!Number.isFinite(p[k])||p[k]<0)p[k]=0;
      if(!Number.isInteger(p.stage)||p.stage<0)p.stage=0;
      for(let k of ['done','best','tanks','sets'])if(!p[k]||Array.isArray(p[k])||typeof p[k]!=='object')p[k]={};
      for(let k of ['stays','refills'])if(!Number.isSafeInteger(p[k])||p[k]<0)p[k]=0;
      return p;
    }
  }catch{}
  return fresh;
}
export function save(profile,store){
  try{store?.setItem(SAVE_KEY,JSON.stringify(profile));return !!store}catch{return false}
}
export const asTime=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
export const clockText=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0');

export function delivery(from,to){
  return {
    id:'takeaway',name:'Made to order',type:'Courier',icon:'bag',pay:Math.max(58,Math.min(295,48+Math.round(distance(from,to)*.069))),
    intro:'Go inside and collect the order at the counter. Deliver it on foot. Other restaurants, cafés and shops have their own orders.',
    finish:'The customer has their order.',
    steps:[
      {place:from,point:from,name:from.name,kind:'counter',goal:'Collect the order inside',action:'Go inside',radius:4.03},
      {place:to,point:to,name:to.name,kind:'deliver',goal:'Take the order to the customer',action:'Deliver',radius:4.7}
    ]
  };
}

export function contracts(places,w,order=null){
  const targets=Object.fromEntries(places.map(p=>[p.id,p]));
  const catalog=foodIndex(w,places);
  const from=catalog.byId.get(order?.from)||catalog.byId.get('food-n6777140085')||catalog.stops[0];
  const to=places.find(p=>p.id===order?.to)||targets.circo;
  const spot=(id,goal,action,kind='foot',title=null)=>{
    let place=targets[id],point=place;
    let car=kind==='drive'||kind==='gate';
    if(car){
      // Line up with the one-way exit at Praça Municipal. At the stadium the
      // taxi takes the apron, while the race stays on Rua de São Martinho.
      const grid=id==='municipio'&&kind==='drive'?{x:-257.4,z:-145.6,a:-2.036}:
        id==='stadium'&&kind==='gate'?{x:-646,z:-1458,a:.2}:place;
      const road=findParking(w,grid,MODELS[1],[],false);
      point={...place,x:road.x,z:road.z,a:road.a,grid:true,pitch:-.05};
    }
    if(id==='circuit'){
      point={...place,...raceway(w).at(kind==='lap'?0:-23)};
    }
    if(kind==='kick'){
      const field=penaltyField[id];
      const [x,z]=fieldXY(field,0,-41.5);
      point={...place,x,z,a:field.a,pitch:-.11};
    }
    if(id==='market'&&kind==='parcel'){
      const [x,z]=marketXY(5.41,-4.42);
      point={...place,x,z};
    }
    return {place,point,goal,action,kind,name:title||place.name,radius:car?12.5:kind==='photo'?9:4.7};
  };
  const pick=(id,what)=>spot(id,'Collect '+what,'Collect','parcel');
  const give=(id,what)=>spot(id,'Deliver '+what,'Deliver','deliver');
  const drive=(id,what,button='Drop off',short)=>spot(id,what,button,'drive',short);
  const photo=(id,name)=>spot(id,'Photograph '+name,'Take photo','photo');
  const gate=(id,label)=>spot(id,'Drive through the checkpoint','Checkpoint','gate',label);
  return [
    {id:'courier',name:'Special delivery',type:'Courier',icon:'box',pay:95,
      intro:'Pick up a roll of film at the photography museum and take it through the old town to the cathedral.',
      finish:'The cathedral archivist has the film.',
      steps:[pick('imagem','the parcel'),give('se','the parcel')]},
    {id:'match',name:'Match day',type:'Taxi',icon:'taxi',pay:145,
      intro:'A supporter is waiting outside the railway station. Pick them up in a car and drive them to A Pedreira.',
      finish:'Your passenger made it before kick-off.',
      steps:[drive('station','Pick up the supporter','Pick up'),drive('stadium','Take the fan to the stadium','Drop off','Estádio Municipal · north entrance')]},
    {id:'angles',name:'Postcards from Braga',type:'Photography',icon:'camera',pay:155,
      intro:'A local print shop needs three street photographs. Find each viewpoint on foot and frame the subject.',
      finish:'Three new prints for the shop window.',
      steps:[photo('raio','the blue façade'),photo('garden','the garden'),photo('republica','the square')]},
    {id:'gardener',name:'Flowers on board',type:'Courier',icon:'flower',pay:165,
      intro:'Load flowers at the market. Deliver bouquets to the town hall and the theatre on foot.',
      finish:'Fresh flowers for the evening events.',
      steps:[pick('market','the flowers inside'),give('municipio','the first bouquet'),give('circo','the last bouquet')]},
    flightTour(w,targets),
    riverRide(w,targets),
    ...(w.transit?[transitJob(w)]:[]),
    {id:'sprint',name:'Northbound',type:'Time trial',icon:'timer',pay:220,par:480,
      intro:'Start a timed drive outside Praça Municipal, pass the market and the stadium, then finish at the airfield. Beat the target for a bonus.',
      finish:'You crossed the line at the airfield.',
      steps:[drive('municipio','Reach the start in a car','Start run'),gate('market','Mercado Municipal'),gate('stadium','Estádio Municipal'),gate('air','Aeródromo de Braga')]},
    {id:'lap',name:'Palmeira hot lap',type:'Circuit',icon:'timer',pay:285,par:145,
      intro:'Take any car to the timing line at Circuito Vasco Sameiro. After the countdown, follow the circuit counterclockwise for one timed lap. Leaving the track costs five seconds.',
      finish:'Lap recorded at Circuito Vasco Sameiro.',
      steps:[drive('circuit','Stop on the starting grid','Start lap','Circuito Vasco Sameiro'),spot('circuit','Complete one lap','','lap','Finish line')]},
    {id:'penalties',name:'Two grounds, two goals',type:'Football',icon:'ball',pay:205,
      intro:'Score from the spot at 1.º de Maio and at A Pedreira. Walk to each ball, aim either side of the keeper and take your shot. You can retry any miss.',
      finish:'A goal in both of Braga’s main stadiums.',
      steps:['primeiro','stadium'].map(id=>spot(id,'Score from the penalty spot','Set up penalty','kick'))},
    {id:'roman',name:'Below the cobbles',type:'Fieldwork',icon:'column',pay:210,
      intro:'Trace the remains of Bracara Augusta. Record the four sites on foot for an archaeology student.',
      finish:'Four entries added to the field notebook.',
      steps:['balneario','domus','termas','idolo'].map(id=>spot(id,'Survey the site on foot','Survey'))},
    {id:'heights',name:'Above the city',type:'Expedition',icon:'mountain',pay:250,
      intro:'Catch the funicular from the lower station, photograph the basilica, then explore the next hill at Sameiro.',
      finish:'Both sanctuaries are in the album.',
      steps:[spot('funicular','Ride the funicular uphill','Ride uphill','ride'),photo('bom','the basilica'),photo('sameiro','the sanctuary')]},
    {id:'encore',name:'The last encore',type:'Courier',icon:'music',pay:280,
      intro:'A string instrument is ready at the museum in Tebosa. Take it back to the musicians at Forum Braga.',
      finish:'The instrument arrived in time for rehearsal.',
      steps:[pick('cordofones','the instrument'),give('forum','the instrument')]},
    {id:'tibaes',name:'West of town',type:'Taxi',icon:'taxi',pay:255,
      intro:'Collect a visitor at the university, call at São Frutuoso, then drive west to the monastery at Tibães.',
      finish:'Your visitor is ready to explore the monastery.',
      steps:[drive('campus','Collect the visitor','Pick up'),drive('frutuoso','Stop at the chapel','Wait for the visitor'),drive('tibaes','Drive to the monastery')]},
    {id:'ridge',name:'Ridge runner',type:'Time trial',icon:'timer',pay:350,par:810,
      intro:'A hill drive from Gualtar to Falperra, via Bom Jesus and Sameiro. Cross each checkpoint in order. A quick finish earns a bonus.',
      finish:'You cleared the ridge route.',
      steps:[drive('campus','Reach the start in a car','Start run'),gate('stairs','Estrada de Bom Jesus'),gate('sameiro','Sameiro'),gate('falperra','Falperra')]},
    {id:'tastes',name:'Taste of the Minho',type:'Courier',icon:'box',pay:335,
      intro:'Pick up a pudding in Priscos. Deliver it to the café at the end of Rua do Souto.',
      finish:'Dessert is served at A Brasileira.',
      steps:[pick('priscos','the pudding'),give('brasileira','the pudding')]},
    ...(from?[delivery(from,to)]:[]),
    {id:'river',name:'Down by the river',type:'Photography',icon:'camera',pay:285,
      intro:'Follow the road north for three pictures of the castle, the bridge and the river beach.',
      finish:'Your riverside photo set is complete.',
      steps:[photo('chica','the castle'),photo('prado','the bridge'),photo('beach','the river')]},
  ];
}

export class Jobs{
  constructor(world,places,data,events){
    this.world=world;
    this.lap=new CircuitLap(world);
    this.list=contracts(places,world,data.order);
    this.places=places;
    this.data=data;this.events=events;
    this.visits=new Set(data.visits);
    this.pin=null;this.elapsedDiff=0;
    this.findJob();
  }
  findJob(){
    this.active=this.list.find(j=>j.id===this.data.active)||null;
    if(!this.active||this.data.stage>=this.active.steps.length)this.data.stage=0;
  }
  get racing(){return this.active?.id==='lap'&&this.data.stage===1}
  get step(){return this.active?.steps[this.data.stage]||null}
  get locked(){return this.data.stage>0&&!!(this.active?.par||this.step?.kind==='drive'||this.active?.id==='sky'||this.active?.id==='line43')}
  get target(){return this.pin||this.step?.point||null}
  start(id){
    if(id===this.data.active){this.pin=null;this.events.changed?.();return}
    this.pin=null;
    this.data.lapDistance=0;
    this.data.active=id;this.data.stage=0;this.data.elapsed=0;this.findJob();
    this.events.changed?.();
    this.events.toast?.(this.active?.icon||'map',this.active?'Job started':'Free roam',this.active?.name||'Explore Braga at your own pace');
  }
  order(from,to){
    if(this.locked||this.data.stage!==0)return false;
    const job=delivery(from,to);
    this.data.order={from:from.id,to:to.id};
    this.list[this.list.findIndex(j=>j.id===job.id)]=job;
    this.active=job;this.pin=null;
    this.data.active=job.id;this.data.elapsed=0;this.advance();
    return true;
  }
  route(place){
    if(this.locked&&place)return;
    const goal=this.step?.point;
    this.pin=place&&goal&&distance(place,goal)<1?null:place;
    this.events.changed?.();
  }
  onLevel(p,goal){
    if(p.spec?.flight&&p.airborne&&p.agl>12&&!goal?.flight)return false;
    if(!Number.isInteger(p.level)||p.level===goal?.level)return true;
    const crossing=this.world.infra.pick(p.x,p.z,p.level);
    if(!crossing||Math.abs(crossing.delta)<1.76)return true;
    // A landmark above the tunnel hasn't been visited by driving below it.
    if(crossing.route.tunnel)return false;
    return !!this.world.infra.pick(goal.x,goal.z,p.level,.26,true);
  }
  canAct(driver){
    const s=this.step;
    if(this.racing)return null;
    if(!s||this.pin||driver.ride||driver.flying||distance(driver.position,s.point)>s.radius||!this.onLevel(driver.position,s.point))return null;
    if(s.launch){
      if(driver.driving&&driver.car.airborne)return null;
      if(driver.driving&&Math.abs(driver.car.speed)>1.95)return {message:'Stop to start'};
      return {action:s.action,key:'E',kind:s.kind};
    }
    if(s.auto)return null;
    if(s.kind==='bus'){
      if(!driver.driving||!driver.car.spec.bus)return {message:'Bring the electric bus'};
      const car=driver.car;
      if(Math.abs(car.speed)>.68)return {message:'Stop at the kerb'};
      if(Math.abs(angDif(car.a,s.point.a))>1.3)return {message:'Turn around'};
      return {action:s.action,key:'E',kind:s.kind};
    }
    const vehicle=s.kind==='drive'||s.kind==='gate';
    if(vehicle&&(!driver.driving||driver.car.spec?.bus||driver.car.spec?.flight||driver.car.spec?.bike&&
      (this.active.type==='Taxi'||this.active.id==='lap'||driver.car.spec.kind!=='motorcycle'))){
      return {message:this.active.type==='Taxi'||this.active.id==='lap'?'Arrive in a car':'Arrive by car or motorcycle'};
    }
    if(!vehicle&&driver.driving)return {message:'Exit the car to continue',key:'F'};
    if(vehicle&&s.kind!=='gate'&&Math.abs(driver.car.speed)>1.95)return {message:'Stop the car'};
    if(s.kind==='photo'){
      const d=angDif(driver.yaw,heading(s.place.tx-driver.p.x,s.place.tz-driver.p.z));
      if(Math.abs(d)>.54)return {message:'Face the landmark',turn:d>0?'right':'left',align:true};
    }
    return {action:s.action,key:'E',kind:s.kind};
  }
  interact(driver){
    const state=this.canAct(driver);
    if(state?.align){
      const p=this.step.place;
      driver.yaw=heading(p.tx-driver.p.x,p.tz-driver.p.z);driver.p.a=driver.yaw;driver.pitch=.121;
      return true;
    }
    if(!state?.action)return false;
    const step=this.step;
    if(step.launch){
      const scooter=step.kind==='pedal'&&driver.car.spec.kind==='scooter';
      this.events.dispatch?.(scooter?{...step.launch,model:7}:step.launch);
    }
    if(step.kind==='depot'||step.kind==='bus'){
      driver.car.boardTime=2.18;
      driver.car.busLoad=step.point.number===8?0:step.point.number;
      driver.car.speed=0;driver.car.doorsOpen=true;
      this.events.doors?.(step.point);
    }
    if(step.kind==='counter'){this.events.visit?.(step.point);return true}
    if(this.active.id==='lap')this.lap.begin(driver);
    if(step.kind==='kick'){this.events.penalty?.(step.place.id);return true}
    if(step.kind==='photo')this.events.photo?.(step.place);
    if(step.kind==='ride')this.events.ride?.();
    if(step.kind==='drive'&&this.data.stage===0&&this.active.type==='Taxi')this.events.board?.();
    this.advance();return true;
  }
  advance(){
    let data=this.data,job=this.active;
    if(!job)return;
    data.stage++;
    if(data.stage===job.steps.length){
      const bonus=job.par&&data.elapsed<=job.par?80:0;
      const base=data.done[job.id]?Math.round(job.pay*.6):job.pay;
      const pay=credit(data,base+bonus);
      data.done[job.id]=(data.done[job.id]||0)+1;
      if(job.par)data.best[job.id]=Math.min(data.best[job.id]||Infinity,Math.round(data.elapsed*100)/100);
      this.events.finish?.(job,pay,data.elapsed,Math.max(0,pay-base));
      data.active=null;data.stage=0;data.elapsed=0;data.lapDistance=0;
      this.active=null;
    }else{
      const prev=job.steps[data.stage-1];
      this.events.toast?.('check',prev.kind==='kick'?'Goal!':prev.kind==='parcel'||prev.kind==='counter'?'Collected':prev.kind==='photo'?'Photo captured':prev.kind==='gate'||prev.kind==='fly'||prev.kind==='cycleGate'?'Checkpoint cleared':prev.kind==='base'?'Flight started':(prev.kind==='drive'||prev.kind==='pedal')&&job.par?'Time trial started':'Stop complete',this.step.goal);
      this.events.cue?.('step');
    }
    this.events.changed?.();
  }
  update(dt,driver) {
    const p=driver.position;
    if(driver.car?.boardTime>0){
      const car=driver.car;
      car.boardTime=Math.max(0,car.boardTime-dt);
      if(!car.boardTime){
        car.doorsOpen=false;
        this.events.cue?.('doors');
      }
    }
    if(this.racing){
      if(this.lap.tick(dt,driver,this.data,this.events))this.advance();
    }else if(this.active?.par&&this.data.stage>0)this.data.elapsed+=dt;
    const step=this.step;
    if(step&&!this.pin&&driver.driving){
      if(step.kind==='gate'&&this.canAct(driver)?.action)this.advance();
      if(step.kind==='cycleGate'&&gentleRide(p.spec)&&distance(p,step.point)<step.radius&&
        (step.point.level==null?this.onLevel(p,step.point):p.level===step.point.level))this.advance();
      if(step.kind==='base'&&p.spec?.flight&&p.airborne&&distance(p,step.point)<step.radius)this.advance();
      if(step.kind==='fly'&&throughRing(p,step))this.advance();
      if(step.kind==='land'&&p.spec?.flight&&p.pad&&!p.airborne&&distance(p,step.point)<step.radius)this.advance();
    }
    this.elapsedDiff-=dt;
    if(this.elapsedDiff>0||driver.ride||driver.flying)return;
    this.elapsedDiff=.24;
    if(this.pin&&distance(this.pin,p)<(driver.driving?8:4)&&this.onLevel(p,this.pin)){
      this.events.toast?.('pin','Waypoint reached',this.pin.name);
      this.pin=null;this.events.cue?.('marker');this.events.changed?.();
    }
    for(let place of this.places){
      const d=distance(place,p);
      if(d>(driver.driving?16:10)||this.visits.has(place.id)||!this.onLevel(p,place))continue;
      this.visits.add(place.id);
      this.data.visits=[...this.visits];
      if(this.visits.size>1){
        const bonus=this.visits.size%10===0?55:5;
        const paid=credit(this.data,bonus);
        this.events.discover?.(place,this.visits.size,paid);
      }
      this.events.save?.();
    }
  }
}

