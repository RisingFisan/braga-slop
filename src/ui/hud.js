import {stations} from '../settings/radio.js';
import {underNova,floorNo} from '../world/sites/nova.js';
import {showCheats} from './cheats.js';
import {GARAGE,inCentre,local,nearMinho,onTerrace} from '../world/sites/minhocenter.js';
import {Gazetteer} from './gazetteer.js';
import {Language} from './language.js';
import {guidance} from './guide.js';
import * as T from 'three';
import {Wardrobe} from './wardrobe.js';
import {Display} from './display.js';
import {icon,esc,crest} from './icons.js';
import {mapKey,placeGlyph,jobGlyph,targetGlyph,glyphSVG,glyphColor} from './mapicons.js';
import {Radar,StreetMap} from './cartography.js';
import {money,metres,clamp,distance,speedText} from '../core/math.js';
import {UPPER,parkingAt,underParque} from '../world/sites/bragaParque.js';
import {district} from '../world/places.js';
import {clockText,asTime,TIME_PRESETS,normaliseTime,timePresetAt} from '../core/daytime.js';
import {basePay} from '../jobs/rewards.js';
import {ADVANCED,PRESET_LABELS,PRESET_ORDER,RENDER_SCALES,graphicsPreset} from '../settings/graphics.js';
import {ACTIVITY_ORDER,ACTIVITY_LABELS,activityLevel} from '../settings/activity.js';
import {WEATHER_ORDER,WEATHER_LABELS} from '../settings/weather.js';
import {MODELS,PAINTS} from '../vehicles/models.js';

const $=s=>document.querySelector(s);
const fill=(node,text)=>{if(node.textContent!==text)node.textContent=text};
const btn=(a,ic,title,key='')=>'<button type="button" class="iconBtn" data-action="'+a+'" aria-label="'+title+'" title="'+title+(key?' ('+key+')':'')+'">'+icon(ic)+'</button>';
const action=(a,s,ic,primary=false)=>'<button class="action'+(primary?' strong':'')+'" data-action="'+a+'">'+icon(ic,17)+s+'</button>';
const padKeys={E:'X',F:'Y',Space:'A',Q:'B',Y:'↑',C:'R3',P:'←',M:'View',J:'↓',O:'→',
  'W / S':'LS','A / D':'LS','Q / E':'LB / RB'};
const cash=n=>money(n);
const LANDMARK_ZONES=[
  [-361,-26,27,'Arco da Porta Nova'],[159,-155,24,'Praça da República'],[-75,-152,29,'Jardim de Santa Bárbara'],
  [367,1237,100,'Estádio 1.º de Maio'],[-406,-1388,99,'Estádio Municipal'],[3984,-522,80,'Bom Jesus do Monte'],
];


export class HUD{
  constructor(game){
    this.game=game;
    this.lang=new Language(game.data,Object.values(game.regions).flatMap(r=>r.stops),game.jobs.list);
    this.directories=new Map();
    this.group='all';this.hub=null;
    document.documentElement.lang=this.lang.pt?'pt-PT':'en';
    this.screen='';this.panel='';this.selection=null;this.focusJob=null;
    this.proj=new T.Vector3();this.lastText='';this.lastRoad=0;
    this.toasts=[];this.showing=false;this.noticeEnd=0;this.nextPlace=null;
    this.ui=$('#game');
    this.ui.innerHTML=[
      '<div id="play"><div class="topShade"></div><div class="bottomShade"></div>',
      '<div id="topleft"><button id="assignment" data-action="jobs" title="Open jobs (J)"></button></div>',
      '<div class="tools"><div class="readouts"><span id="timeIcon">'+icon('sun',18)+'</span><b id="time"></b><i></i><b id="balance"></b></div>',
        btn('sound','sound','Toggle sound','B'),btn('pause','pause','Pause','Esc')+'</div>',
      '<button class="radar" data-action="map" title="City map (M)" aria-label="Open city map"><canvas id="radar"></canvas><div class="mapKey">M</div></button>',
      '<div id="roadLabel"><span id="roadName"></span><span id="area"></span></div>',
      '<div id="directions" hidden></div><div id="lapBanner" hidden></div><div id="aim"></div><button id="interact" data-action="context"></button>',
      '<div id="hints"></div><div id="dial" hidden><div class="dialText"><span id="gear">D</span><strong id="speed">000</strong> <span>KM/H</span></div><div class="speedRail"><div id="speedFill"></div></div><div id="vehicleName"></div><div id="fuelBar" hidden></div></div>',
      '<div class="banner" id="toast" hidden></div><div class="banner" id="discovery" hidden></div><div id="finish" hidden></div>',
      '<button id="newCard" data-action="seeAlbum" title="Open postcard album" hidden><img alt=""><span>Postcard album</span></button>',
      '<div id="frame" hidden><i></i><i></i><i></i><i></i></div>',
      '<div id="touch"><div id="pad"><div></div></div><div class="touchBtns" id="touchBtns"></div></div></div>',
      '<div id="overlay" hidden><section id="counterPane" role="dialog" aria-labelledby="counterName" hidden></section>',
      '<div class="menu" id="gameMenu"><header><div id="tabs" role="tablist" aria-label="Game menu"></div>'+btn('resume','close','Resume game','Esc')+'</header>',
      '<section id="mapPane" hidden><div class="sidebar"><div class="sideHead"><div id="regions" role="group" aria-label="Map area"><button data-region="braga">Braga</button><button data-region="tecmaia">TecMaia</button></div><h2><b id="mapTitle"></b><span id="totalSites"></span></h2>',
        '<label id="searchBox">'+icon('search',18)+'<input autocomplete="off" type="search" placeholder="Place, business or street" aria-label="Place, business or street" id="search"></label></div><div id="mapFilters"></div><div class="scroll" id="places"></div></div>',
      '<div id="mapBox"><canvas id="bigMap" aria-label="Interactive city map"></canvas><div class="mapTools">'+btn('in','plus','Zoom in')+btn('out','minus','Zoom out')+btn('locate','locate','Recenter on player')+btn('fit','full','Show whole city')+'</div>',
      '<details id="mapLegend" class="scroll"><summary>'+icon('map',16)+'Map key'+icon('chevron',14)+'</summary>'+mapKey()+'</details>',
      '<span id="credits">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> · <span id="bragaSources">Microsoft · Mapzen</span><a id="campusSources" hidden href="https://mapterhorn.com/attribution/#pt" target="_blank" rel="noopener">DGT · Mapterhorn</a></span>',
      '<div id="placeCard" hidden></div></div></section>',
      '<section id="subPane" hidden></section><footer id="footer"></footer></div></div><div id="flash"></div>'
    ].join('');
    this.el={};
    for(let n of this.ui.querySelectorAll('[id]'))this.el[n.id]=n;
    this.radar=new Radar(this.el.radar,game.w,game.regions.braga.stops);
    this.map=new StreetMap(this.el.bigMap,game.w,game.places,game.driver,game.nav,game.jobs,p=>this.select(p,false));
    this.el.mapFilters.innerHTML=[['all','compass','All'],['food','food','Food'],['cafes','cafes','Cafés'],['groceries','groceries','Groceries'],['fuel','fuel','Fuel'],['gym','gym','Gyms'],['hotel','hotel','Hotels'],['streets','route','Streets']].map(([group,glyph,label])=>
      '<button data-group="'+group+'" aria-pressed="false">'+icon(glyph,16)+'<span>'+label+'</span></button>').join('');
    this.el.mapPane.addEventListener('pointerdown',e=>{
      if(!this.el.mapLegend.contains(e.target))this.el.mapLegend.open=false;
    });
    this.el.search.oninput=()=>{this.hub=null;this.unselect();this.el.places.scrollTop=0};
    this.el.places.onscroll=()=>{
      const list=this.el.places;
      if(this.moreFrom<this.results?.length&&list.scrollTop+list.clientHeight>list.scrollHeight-240)this.morePlaces();
    };
    this.el.search.onkeydown=e=>{
      if(e.key==='Enter'){
        e.preventDefault();e.stopPropagation();
        let a=this.el.places.querySelector('button');
        if(a){a.click();this.el.search.blur()}
      }
    };
    this.el.tabs.onkeydown=e=>{
      const tabs=[...this.el.tabs.children],index=tabs.indexOf(e.target);
      const next={ArrowLeft:(index+tabs.length-1)%tabs.length,ArrowRight:(index+1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
      if(next===undefined)return;
      e.preventDefault();e.stopPropagation();
      tabs[next].click();
      this.el.tabs.children[next].focus();
    };
    this.ui.addEventListener('click',e=>{
      let target=e.target.closest('button');
      if(!target||target.disabled)return;
      if(target.matches('[role="tab"]')){
        if(!target.classList.contains('chosen')||target.dataset.action==='options')this.game.command(target.dataset.action);
        this.el.tabs.querySelector('.chosen')?.focus({preventScroll:true});
        return;
      }
      if(target.dataset.action)this.game.command(target.dataset.action);
      if(target.dataset.region)this.showRegion(target.dataset.region);
      if(target.dataset.group||target.dataset.hub){
        this.group=target.dataset.group||'all';this.hub=target.dataset.hub||null;
        if(this.hub)this.el.search.value='';
        this.el.places.scrollTop=0;this.unselect();
      }
      if(target.dataset.place)this.select(this.directory.find(target.dataset.place),true);
      if(target.dataset.job){this.focusJob=target.dataset.job;this.showJobs()}
      if(target.dataset.model!==undefined){this.model=+target.dataset.model;this.showGarage()}
      if(target.dataset.paint!==undefined){this.paint=+target.dataset.paint;this.showGarage()}
      if(document.activeElement===target&&e.detail)target.blur();
    });
    this.display=new Display(this);
    this.wardrobe=new Wardrobe(this);
    this.sound();
    this.refresh();
    this.lang.apply(this.ui);
  }
  sound(){
    let node=$('.tools [data-action="sound"]');
    node.innerHTML=icon(this.game.data.muted?'mute':'sound');
    node.setAttribute('aria-pressed',String(!this.game.data.muted));
  }
  renderHints(){
    let d=this.game.driver,v=d.driving,c=this.el;
    const road=v&&!d.car.spec.flight;
    const labelled=(key,tag,cmd='')=>{
      if(this.game.input.usingController){
        if(key==='WASD')key=road?'LS + RT / LT':'LS';
        else if(key==='Shift')key=road?'RB':'RT';
        else if(key==='?'){key='Menu';tag='Settings';cmd='pause'}
        else key=padKeys[key]||key;
      }
      return '<button class="hint" data-action="'+cmd+'"><kbd>'+key+'</kbd>'+tag+'</button>';
    };
    const hold=(key,label)=>'<button data-hold="'+key+'">'+label+'</button>';
    const act=(cmd,label)=>'<button data-action="'+cmd+'">'+label+'</button>';
    const cam='<button aria-label="Change camera" data-action="camera">'+icon('camera')+'</button>';
    const cameraHint=labelled('C','Camera','camera');
    const apply=(hints,touch,dial,name)=>{
      c.hints.innerHTML=hints;c.touchBtns.innerHTML=touch;
      this.lang.apply(c.hints,c.touchBtns);
      if(dial!==undefined)c.dial.hidden=!dial;
      if(name!==undefined)fill(c.vehicleName,name);
    };
    this.wasDriving=v;this.wasFlying=d.flying;
    c.touchBtns.classList.toggle('pilot',d.flying||v&&!!d.car.spec.flight);
    c.dial.classList.toggle('flight',d.flying||v&&!!d.car.spec.flight);
    if(d.ride)return apply(
      labelled('E','Skip ride','use')+(d.ride.rail?labelled('C','Camera','camera'):'')+labelled('P','Postcard','postcard'),
      d.ride.rail?cam:'',false);
    if(d.flying){
      c.fuelBar.hidden=true;
      return apply(
        labelled('WASD','Fly','help')+labelled('Space','Climb','help')+labelled('Q','Descend','help')+labelled('Shift','Boost','help')+cameraHint+labelled('Y','Land','toggleFlight'),
        hold('Space','Up')+hold('KeyQ','Down')+hold('ShiftLeft','Boost')+act('toggleFlight','Land')+cam,true,this.lang.text('Above ground'));
    }
    const workout=this.game.visits.activities.work;
    if(workout)return apply(
      (workout.reps?labelled('Space','Repeat','use'):labelled('W / S','Change pace','help'))+labelled('F','Step away','vehicle')+labelled('C','Camera','camera'),
      hold('Space',workout.reps?'Repeat':'Faster')+act('vehicle','Step away')+cam,false);
    if(this.game.visits.active)return apply(
      labelled('WASD','Move','help')+labelled('E','Interact','use')+labelled('F','Exit to street','vehicle')+labelled('C','Camera','camera'),
      act('vehicle','Leave')+act('jump','Jump')+cam,false);
    if(this.game.football.active)return apply(
      labelled('A / D','Aim','help')+labelled('E','Shoot','use')+labelled('F','Step away','cancelKick'),
      act('use','Shoot')+act('cancelKick','Leave'));
    if(v&&d.car.spec.bus)return apply(
      labelled('WASD','Drive','help')+labelled('Space','Brake','help')+labelled('O','Doors','doors')+labelled('F','Exit','vehicle')+cameraHint+labelled('M','Map','map'),
      hold('Space','Brake')+act('doors','Doors')+act('vehicle','Exit')+cam,true,d.car.spec.name);
    if(v&&(d.car.spec.flight||d.car.spec.bike)){
      const flight=d.car.spec.flight,cycle=d.car.spec.kind==='bicycle';
      return apply(
        flight?labelled('WASD','Fly','help')+labelled('Q / E','Strafe','help')+labelled('Shift','Climb','help')+labelled('Space','Descend','help')+labelled('F','Exit','vehicle')+cameraHint+labelled('M','Map','map')
          :labelled('WASD','Ride','help')+(cycle?labelled('Shift','Sprint','help'):'')+labelled('Space','Brake','help')+labelled('F','Dismount','vehicle')+cameraHint+labelled('M','Map','map')+labelled('J','Jobs','jobs'),
        (flight?hold('KeyQ','←')+hold('ShiftLeft','Up')+hold('KeyE','→')+hold('Space','Down'):(cycle?hold('ShiftLeft','Sprint'):'')+hold('Space','Brake'))+act('vehicle','Exit')+cam,
        true,d.car.spec.name);
    }
    apply(
      v?labelled('WASD','Drive','help')+labelled('Space','Handbrake','help')+labelled('F','Exit','vehicle')+cameraHint+labelled('M','Map','map')+labelled('J','Jobs','jobs')
        :labelled('WASD','Move','help')+labelled('Shift','Sprint','help')+cameraHint+labelled('M','Map','map')+labelled('J','Jobs','jobs')+labelled('?','Controls','help'),
      (v?hold('Space','Brake')+act('vehicle','Exit'):hold('ShiftLeft','Run')+act('jump','Jump'))+'<button aria-label="Jobs" data-action="jobs">'+icon('jobs')+'</button>'+cam,
      v,d.car.spec.name);
  }
  refresh(){
    const {jobs,data,driver}=this.game,{assignment}=this.el;
    const campus=this.game.w.region==='tecmaia';
    let job=campus?null:jobs.active,s=jobs.step,pin=jobs.pin;
    let main=pin?'Waypoint':job?job.name:'Free roam';
    let sub=pin?pin.name:s?(job.id==='takeaway'&&s.kind==='deliver'?s.name:s.goal):'Find a job';
    if(campus&&!pin){main='TecMaia';sub='Explore the park'}
    assignment.dataset.action=pin||campus?'map':'jobs';
    assignment.innerHTML='<span class="objectiveIcon">'+(jobs.target?glyphSVG(targetGlyph(jobs),22):icon('compass',22))+'</span>'+
      '<span class="objectiveText"><span class="objectiveHead">'+esc(main)+(s&&!pin?'<span class="stage">'+(data.stage+1)+'/'+job.steps.length+'</span>':'')+'</span>'+
      '<span class="goal">'+esc(sub)+'</span></span>'+
      '<span class="cornerArrow">'+icon('chevron',16)+'</span>'+
      (job?.par&&data.stage&&!pin?'<span id="race"></span>':'');
    this.el.aim.innerHTML='<div class="missionMark"><span>'+glyphSVG(targetGlyph(jobs),19)+'</span></div><b id="metres"></b>';
    this.lang.apply(assignment);
    this.distance=$('#metres');this.race=$('#race');this.el.aim.classList.toggle('waypoint',!!pin);
    this.lastText='';this.lastRoad=0;this.renderHints();this.display.change();
  }
  worldPoint(pos,y){
    const p=this.proj,camera=this.game.camera;
    p.set(pos.x,y,pos.z);
    p.project(camera);
    let u=p.x,v=p.y,behind=p.z>1||p.z< -1;
    if(behind){u=-u;v=.15;if(Math.abs(u)<.01)u=1}
    const edge=behind||Math.abs(u)>.91||Math.abs(v)>.76;
    let x=clamp((u+1)*innerWidth/2,36,innerWidth-36),z=clamp((1-v)*innerHeight/2,112,innerHeight-159);
    if(behind)x=u<0?35:innerWidth-35;
    return {x,z,edge,behind};
  }
  context(now){
    const {jobs,driver,nearStation}=this.game;
    const c=this.el;
    let v=driver.nearby,pos=driver.position;
    const state=jobs.canAct(driver);
    let label='',key='',car=null;
    const visit=this.game.visits;
    if(driver.flying){c.interact.hidden=true;return}
    if(visit.room){label=visit.prompt||'';key='E'}
    else if(this.game.football.active){
      if(this.game.football.elapsed<0){label=this.game.input.touch||this.game.input.usingController?'Aim with the pad':'Aim with A / D  ·  Shoot';key='E'}
    }else if(driver.seated){key='E';label='Stand up'}
    else if(driver.driving&&driver.car.boardTime>0){label='Boarding passengers'}
    else if(jobs.racing){label='';}
    else if(driver.ride){
      label='Skip ride';key='E';
    }else if(this.game.shuttle){
      label=this.game.w.region==='braga'?'Shuttle to TecMaia':'Shuttle to Minho Center';key='E';
    }else if(state){
      if(state.kind!=='gate'){
        if(state.action){label=state.action;key='E'}
        else if(state.align){label='Frame the landmark';key='E'}
        else if(state.key){label=state.message;key=state.key}
        else if(v&&!driver.driving){label='Enter vehicle';key='F';car=v}
        else {label=state.message}
      }
    }else if(!driver.driving&&nearStation()){
      key='E';label='Ride funicular';
    }else if(this.game.train.nearby(this.game)){
      key='E';label=this.game.train.nearby(this.game)==='station'?'Train to Braga':'Train to Ferreiros';
    }else if(this.game.fuel.nearby()){key='E';label=this.game.fuel.prompt}
    else if(visit.near){key='E';label=visit.prompt}
    else if(driver.nearbyLift){key='E';label=driver.nearbyLift.level===UPPER?'Lift to Piso 2':'Lift to Piso 1'}
    else if(driver.nearbyBench){
      const b=driver.nearbyBench;
      key='E';label=b.cinema?'Take a seat':b.chair?'Sit at table':'Sit on bench';
    }
    else if(v){
      car=v;key='F';label='Enter vehicle';
    }
    if(car?.spec?.kind&&label==='Enter vehicle')label=this.lang.text(car.spec.flight?'Fly':car.spec.bus?'Drive':'Ride')+' · '+car.spec.name;
    const node=c.interact;
    if(this.game.input.usingController)key=padKeys[key]||key;
    node.hidden=!label;
    let cache=key+label;
    if(cache!==this.lastText){
      this.lastText=cache;
      node.innerHTML=(key?'<kbd>'+esc(key)+'</kbd>':'')+esc(this.lang.text(label));
    }
    if(!label)return;
    const touch=this.game.input.touch;
    const attach=car&&!touch&&innerWidth>700;
    let ok=false;
    if(attach){
      let point=this.worldPoint(car,car.y+car.spec.roof+.442);
      if(!point.edge&&point.z>110&&point.z<innerHeight-135&&Math.abs(point.x-innerWidth/2)>88){
        node.style.left=clamp(point.x,133,innerWidth-111)+'px';node.style.top=point.z+'px';ok=true;
      }
    }
    node.classList.toggle('atCar',ok);
    if(!ok){node.style.left='50%';node.style.top=''}
  }
  draw(t,dt) {
    if(this.screen)return;
    const {w,camera,data,driver,jobs,nav}=this.game;
    const c=this.el,p=driver.position;
    if(this.wasDriving!==driver.driving||this.wasFlying!==driver.flying)this.renderHints();
    fill(c.time,clockText(data.clock));fill(c.balance,cash(data.cash));
    const night=data.clock<390||data.clock>1190;
    if(this.night!==night){c.timeIcon.innerHTML=icon(night?'moon':'sun',18);this.night=night}
    if(this.race)fill(this.race,asTime(data.elapsed)+' / '+asTime(jobs.active.par)+(jobs.racing?' · '+jobs.lap.percent+'%':''));
    const football=this.game.football;
    const practice=this.game.visits.activities.work;
    const banner=practice?this.game.visits.activities.stats:football.active?football.result:jobs.racing&&jobs.lap.banner;
    c.lapBanner.hidden=!banner;
    c.lapBanner.classList.toggle('workout',!!practice);
    if(banner){
      fill(c.lapBanner,this.lang.text(banner));
      c.lapBanner.classList.toggle('small',banner.length>2);
    }
    if(!driver.driving||driver.car.spec.flight||!data.pins||!nav.target||banner||innerWidth<740){
      c.directions.hidden=true;this.navAt=0;
    }else if(!this.navAt||this.navAt<t||this.navTarget!==nav.target){
      this.navAt=t+.22;this.navTarget=nav.target;
      const turn=guidance(p,nav,w,jobs.racing);
      c.directions.hidden=!turn;
      if(turn){
        const id=turn.dir===3?'restart':turn.dir===1?'rightTurn':turn.dir===-1?'leftTurn':'straight';
        c.directions.innerHTML=icon(id,22)+'<div><b>'+esc(this.lang.text(turn.text))+'</b><small>'+esc(this.lang.text(turn.detail))+'</small></div>';
      }
    }
    if(driver.flying){
      fill(c.speed,String(speedText(p.airSpeed)).padStart(3,'0'));
      fill(c.gear,Math.round(p.agl)+' m');
      c.speedFill.style.width=(Math.min(1,p.airSpeed/Math.hypot(65,33))*100)+'%';
    }else if(driver.driving){
      const car=driver.car;
      fill(c.speed,String(speedText(car.speed)).padStart(3,'0'));
      if(car.spec.flight){
        fill(c.gear,Math.round(car.agl)+' m');
        const status=car.airborne?(car.pad?'Helipad':car.landable?'Clear to land':'Hover'):car.rpm<.47?'Starting':'On the ground';
        fill(c.vehicleName,this.lang.text(status));
      }else if(car.spec.bus){
        fill(c.gear,car.speed<-.1?'R':Math.abs(car.speed)<.1?'N':'D');
        fill(c.vehicleName,car.doorsOpen?this.lang.text('Doors open'):jobs.step?.kind==='bus'?
          jobs.active.route.line+' · '+jobs.step.name:car.spec.name);
      }else if(car.spec.bike)fill(c.gear,car.speed<-.1?'R':car.sprinting?'S':car.speed<.02?'N':'D');
      else fill(c.gear,car.speed<-.1?'R':Math.abs(car.speed)<.1?'N':String(Math.min(6,1+Math.floor(car.speed/8))));
      this.game.fuel.draw();
      c.speedFill.style.width=(Math.min(1,Math.abs(car.speed)/car.spec.top)*100)+'%';
    }
    if(this.lastRoad<=t){
      this.lastRoad=t+.42;
      let s=w.nearestRoad(p.x,p.z,{named:true,limit:55});
      let loc=driver.ride?.rail?'Linha de Braga':driver.ride?'Elevador do Bom Jesus':s&&s.dist<39?s.road.name:w.region==='tecmaia'?'TecMaia':'Braga';
      for(const [x,z,r,name] of LANDMARK_ZONES)if(distance(p,{x,z})<r)loc=name;
      loc=w.infra.routes[p.level]?.name||loc;
      if(p.level===GARAGE)loc=parkingAt(p.x,p.z,p.level)?'Braga Parque · P -1':'Minho Center · P -1';
      else if(underNova(w,p))loc='Nova Arcada · Piso '+floorNo(p.level);
      else if(underParque(w,p))loc='Braga Parque · Piso '+(p.level===UPPER?2:1);
      else if(w.minho&&!driver.flying&&!p.spec?.flight&&p.level==null&&nearMinho(p.x,p.z)){
        const [u,v]=local(p.x,p.z);
        if(inCentre(w,p.x,p.z))loc=v< -51?'Continente':v> -19&&Math.abs(u-57.5)<16?'Minho Center · Restauração':'Minho Center';
        else if(onTerrace(u,v))loc='Minho Center';
      }
      if(w.officeCeiling&&p.y<(w.officeCeiling(p.x,p.z,p.level)??-Infinity))loc='Critical Manufacturing';
      const shop=this.game.visits.stop;
      fill(c.roadName,shop?.name||loc);fill(c.area,shop?this.lang.text(shop.category):district(p.x,p.z,w));
    }
    c.aim.hidden=this.game.visits.active||!jobs.target||!!driver.ride||jobs.racing||football.active;
    if(!c.aim.hidden){
      const target=jobs.target,d=distance(p,target);
      const flight=target.flight&&p.spec?.flight;
      const above=flight?target.y+(target.pad?3.3:Math.min(49,d*.119)):
        w.floor(target.x,target.z,target.level)+clamp(2.07+d*.032,2.1,14.4);
      let q=this.worldPoint(target,above);
      let x=q.x,z=q.z;
      if(z<208&&x<299){z=212}
      if(z>innerHeight-261&&x<226){z=innerHeight-266}
      if(q.behind)z=innerHeight*.49;
      if(d<3.2&&jobs.canAct(driver)?.action)c.aim.hidden=true;
      c.aim.classList.toggle('edgeL',q.edge&&x<innerWidth*.5);
      c.aim.classList.toggle('edgeR',q.edge&&x>=innerWidth*.5);
      c.aim.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(z+Math.sin(t*2.7)*3)+'px,0) translate(-50%,-100%)';
      const delta=flight?Math.round(target.y-p.y):0;
      const heightHint=flight&&Math.abs(delta)>(target.pad?1:12)?
        '  '+(delta>0?'↑':'↓')+Math.abs(delta)+' m':'';
      fill(this.distance,metres(d)+heightHint);
    }
    this.context(t);
    this.display.draw(t);
    if(this.game.visits.active)this.radar.indoor(driver,this.game.visits,t);
    else this.radar.draw(driver,jobs,nav,t);
    if(t>this.cardEnd&&!c.newCard.hidden)c.newCard.hidden=true;
    if(t>this.noticeEnd&&!c.toast.hidden)c.toast.hidden=true;
    if(t>this.discoveryEnd&&!c.discovery.hidden)c.discovery.hidden=true;
    if(t>this.finishEnd&&!c.finish.hidden)c.finish.hidden=true;
  }
  banner(node,html,endKey,sec){
    node.innerHTML=html;this.lang.apply(node);node.hidden=false;this[endKey]=this.game.t+sec;
  }
  toast(ic,title,detail){
    this.banner(this.el.toast,'<span>'+icon(ic,21)+'</span><div><b>'+esc(title)+'</b><small>'+esc(detail)+'</small></div>','noticeEnd',3.46);
  }
  discover(l,n,m){
    this.banner(this.el.discovery,'<span>'+glyphSVG(placeGlyph(l),20)+'</span><div><small>Location found · '+n+' / '+this.game.places.length+'</small><b>'+esc(l.name)+'</b></div><strong>+'+cash(m)+'</strong>','discoveryEnd',3.15);
  }
  finish(job,pay,time,bonus){
    this.banner(this.el.finish,'<div class="eyebrow">'+icon('check')+' Job complete</div><strong>'+esc(job.name)+'</strong>'+
      '<p>'+esc(job.finish)+'</p><div class="finishStats">+'+cash(pay)+(job.par?' · '+asTime(time)+(bonus?' · Time bonus included':''):'')+'</div>'+action('jobs','Choose another job','jobs',true),'finishEnd',7.5);
  }
  peek(card){
    const button=this.el.newCard;
    button.querySelector('img').src=card.url;
    button.hidden=false;
    this.cardEnd=this.game.t+3.45;
  }
  album(){
    const items=this.game.album.items;
    this.el.subPane.innerHTML='<div class="single scroll"><div class="eyebrow">'+icon('camera',16)+' Braga, Portugal</div><h2>Postcard album</h2>'+
      '<p>'+(items.length?'Choose a postcard to download a copy. The album holds your twelve most recent shots.':'Take a postcard in Settings or press P while exploring. Pictures from photography jobs also appear here.')+'</p>'+
      '<div class="shots">'+items.map((item,i)=>'<a download="Braga-'+(i+1)+'.jpg"><img alt=""><span>'+esc(item.name)+icon('save',16)+'</span></a>').join('')+'</div>'+
      '<div class="actions">'+action('backOptions','Back to settings','settings')+action('resume','Resume game','play',true)+'</div></div>';
    this.lang.apply(this.el.subPane);
    this.el.subPane.querySelectorAll('.shots a').forEach((a,i)=>{
      a.href=items[i].url;a.querySelector('img').src=items[i].url;
    });
  }
  flash(){
    this.el.flash.classList.remove('flashing');
    void this.el.flash.offsetWidth;
    this.el.flash.classList.add('flashing');
  }


  open(screen){
    const c=this.el,{jobs,data,driver}=this.game;
    this.screen=screen;
    c.overlay.hidden=false;c.play.hidden=true;
    c.gameMenu.hidden=screen==='counter';c.counterPane.hidden=screen!=='counter';
    if(screen==='counter'){this.game.visits.counter();return}
    const setup=this.game.inMainMenu;
    c.overlay.classList.toggle('titleScreen',screen==='welcome');
    c.gameMenu.classList.toggle('setup',setup);
    const tabs=setup?[['welcome','home','Main menu'],['character','person','Character'],['pause','settings','Settings']]:
      [['map','map','Map'],['jobs','jobs','Jobs'],['garage','car','Garage'],['character','person','Character'],['help','keyboard','Controls'],['pause','settings','Settings']];
    const selected=tabs.some(([key])=>key===screen);
    c.tabs.innerHTML=tabs.map(([key,i,s])=>
      '<button role="tab" id="tab-'+key+'" aria-selected="'+(key===screen)+'" tabindex="'+(key===screen||!selected&&key==='map'?0:-1)+'" aria-controls="'+(key==='map'?'mapPane':'subPane')+'" aria-label="'+s+'" title="'+s+'" data-action="'+(key==='pause'?'options':key)+'" class="'+(key===screen?'chosen':'')+'">'+icon(i,18)+'<span>'+s+'</span></button>').join('');
    c.mapPane.hidden=screen!=='map';c.subPane.hidden=screen==='map';
    const panel=screen==='map'?c.mapPane:c.subPane;
    if(selected){
      panel.setAttribute('role','tabpanel');
      panel.setAttribute('aria-labelledby','tab-'+screen);
    }else{
      panel.removeAttribute('role');panel.removeAttribute('aria-labelledby');
    }
    if(screen==='welcome'){
      c.subPane.className='welcomePane';
      c.subPane.innerHTML='<div class="welcomeContent"><div class="cityTitle">'+crest+'<div><h1>BRAGA</h1><div>OPEN CITY</div></div></div>'+
        action('startGame',data.started?'Continue game':'Start game','play',true)+action('character','Customise character','person')+
        action('options','Settings','settings')+'</div>';
      this.lang.apply(c.subPane);
      c.subPane.querySelector('button').focus({preventScroll:true});
      return;
    }
    const town=this.game.w.region==='tecmaia'?'Maia':'Braga';
    c.footer.innerHTML='<span>'+icon('pin',15)+esc(district(driver.position.x,driver.position.z,this.game.w))+' &nbsp; · &nbsp; '+town+', Portugal</span><span class="wallet">'+cash(data.cash)+'</span><span class="footResume"><kbd>Esc</kbd> Resume</span>';
    if(setup)c.footer.innerHTML='<span class="footResume"><kbd>Esc</kbd> Main menu</span>';
    if(this.game.input.usingController)c.footer.querySelector('kbd').textContent='B';
    this.lang.apply(c.tabs,c.footer);
    c.subPane.className=screen+'Pane';
    if(screen==='tenant'){this.game.visits.doorway();return}
    if(screen==='stay'){this.game.visits.activities.menu();return}
    if(screen==='refuel'){this.game.fuel.menu();return}
    if(screen==='map'){
      this.showRegion(this.game.w.region);
    }else if(screen==='jobs'){
      this.focusJob=jobs.active?.id||jobs.list.find(j=>!data.done[j.id])?.id||jobs.list[0].id;
      this.showJobs();
    }else if(screen==='garage'){
      this.model=data.model;this.paint=data.paint;
      this.showGarage();
    }else if(screen==='character')this.wardrobe.open();
    else if(screen==='help'){this.showHelp();this.lang.apply(c.subPane)}
    else this.options();
  }
  regionChanged(region){
    this.map.nav=this.game.nav;
    Object.assign(this.radar,{w:region.w,places:region.stops,center:null,next:0});
  }
  showRegion(id){
    const {driver,jobs,regions}=this.game,c=this.el,region=regions[id];
    const {w,stops}=region;
    if(!this.directories.has(w))this.directories.set(w,new Gazetteer(w,stops,this.lang));
    this.directory=this.directories.get(w);
    this.map.w=w;this.map.places=stops;
    this.selection=this.map.focus=null;c.placeCard.hidden=true;c.mapLegend.open=false;
    this.group='all';this.hub=null;c.search.value='';c.places.scrollTop=0;
    for(const node of c.regions.children)node.setAttribute('aria-pressed',String(node.dataset.region===id));
    fill(c.mapTitle,this.lang.text(id==='tecmaia'?'Campus map':'City map'));
    c.bragaSources.hidden=id==='tecmaia';
    c.campusSources.hidden=id!=='tecmaia';
    c.mapFilters.classList.toggle('campus',id==='tecmaia');
    this.placeList();
    if(!this.map.local||id==='tecmaia'){this.map.fit();return}
    const p=driver.position,goal=jobs.target;
    if(goal&&distance(p,goal)>120){
      const zoom=clamp(Math.min((c.bigMap.clientWidth-128)/(Math.abs(p.x-goal.x)+6),(c.bigMap.clientHeight-124)/(Math.abs(p.z-goal.z)+6)),.037,1.3);
      this.map.center({x:(p.x+goal.x)/2,z:(p.z+goal.z)/2},zoom);
    }else this.map.center(p,driver.driving?.64:1.04);
  }
  close(){
    this.screen='';this.el.overlay.hidden=true;
    this.el.overlay.classList.remove('titleScreen');
    this.el.gameMenu.classList.remove('setup');
    this.el.play.hidden=false;this.el.finish.hidden=true;
    this.display.wake();
    this.el.search.blur();this.game.canvas.focus({preventScroll:true});
  }
  showJobs(){
    const {jobs,data,driver}=this.game;
    const c=this.el.subPane;
    const a=jobs.list.find(j=>j.id===this.focusJob);
    const list=jobs.list.map((j,i)=>{
      const done=data.done[j.id],active=j===jobs.active;
      return '<button class="row '+(a===j?'selected':'')+'" data-job="'+j.id+'"><span class="rowIcon">'+icon(j.icon,19)+'</span><span><b>'+esc(j.name)+'</b><small>'+j.type+' · '+j.steps.length+' stops</small></span><i>'+(active?'Active':done?icon('check',18):cash(j.pay))+'</i></button>';
    }).join('');
    let active=a===jobs.active;
    const scroll=$('#jobList')?.scrollTop||0;
    c.innerHTML='<div class="sidebar"><div class="sideHead"><div class="eyebrow">Street work</div><h2>Jobs <span>'+Object.keys(data.done).length+' / '+jobs.list.length+'</span></h2></div><div class="scroll" id="jobList">'+list+'</div></div>'+
      '<div class="details scroll"><div class="inner"><div class="eyebrow">'+icon(a.icon)+' '+a.type+'</div><h2>'+esc(a.name)+'</h2><p>'+esc(a.intro)+'</p>'+
      '<div class="stats"><div><small>Payout</small><strong>'+cash(basePay(a,data))+'</strong></div>'+
      '<div><small>First stop</small><strong>'+(this.game.w.region==='tecmaia'?'Braga':metres(distance(driver.position,a.steps[0].point)))+'</strong></div>'+
      (a.par?'<div><small>Bonus target</small><strong>'+asTime(a.par)+'</strong></div>':'')+
      (data.best[a.id]?'<div><small>Best time</small><strong>'+asTime(data.best[a.id])+'</strong></div>':'')+'</div>'+
      '<div class="routeSteps">'+a.steps.map((s,i)=>'<div class="step '+(active&&data.stage===i?'current':'')+'"><div>'+(active&&data.stage>i?icon('check',16):String(i+1).padStart(2,'0'))+'</div><div><b>'+esc(s.name)+'</b><small>'+esc(s.goal)+'</small></div></div>').join('')+'</div>'+
      (jobs.active&&!active&&data.stage>0?'<p class="warning">Starting this job will clear your current job’s progress.</p>':'')+
      '<div class="actions">'+action('takeJob',this.game.w.region==='tecmaia'?'Return to Braga for job':active?'Continue job':data.done[a.id]?'Play again':'Start job',active?'play':'arrow',true)+
      (active?action('roam','Free roam','compass'):'')+action('jobMap','Show stop','map')+'</div></div></div>';
    this.lang.apply(c);
    $('#jobList').scrollTop=scroll;
    if(!scroll&&active&&jobs.list.indexOf(a)>4)$('#jobList .selected').scrollIntoView({block:'nearest'});
  }
  showGarage(){
    const {data,driver,jobs}=this.game;
    const s=MODELS[this.model],owned=data.cars.includes(this.model),p=PAINTS[this.paint];
    const current=data.model===this.model&&data.paint===this.paint;
    const price=owned?0:s.price;
    const bars=(label,v,text)=>'<div class="statbar"><span>'+label+'</span><div><div style="width:'+v+'%"></div></div><strong>'+text+'</strong></div>';
    const list=MODELS.map((m,i)=>'<button class="row '+(i===this.model?'selected':'')+'" data-model="'+i+'"><span class="rowIcon">'+icon(m.kind||'car')+'</span><span><b>'+m.name+'</b><small>'+m.tag+'</small></span><i>'+(data.cars.includes(i)?i===data.model?'Active':icon('check',17):cash(m.price))+'</i></button>').join('');
    this.el.subPane.innerHTML='<div class="sidebar"><div class="sideHead"><div class="eyebrow">Your collection</div><h2>Garage <span>'+data.cars.length+' / '+MODELS.length+'</span></h2></div><div class="scroll">'+list+'</div></div>'+
      '<div class="details scroll"><div class="inner"><div class="eyebrow">'+icon(s.kind||'car')+s.tag+'</div><h2>'+s.name+'</h2><div class="garagePreview"><canvas id="carPreview" aria-label="'+s.name+' in '+p.name+'"></canvas></div>'+
      bars('Top speed',s.top/56*100,Math.round(s.top*3.6)+' km/h')+bars('Acceleration',s.accel/14*100,s.accel.toFixed(1)+' m/s²')+(s.flight?bars('Climb rate',79,'15.9 m/s'):bars('Grip',s.grip/17*100,s.grip.toFixed(1)))+
      '<div class="paintLabel">Paint <b>'+p.name+'</b></div><div class="swatches">'+PAINTS.map((a,i)=>'<button data-paint="'+i+'" style="background:#'+a.color.toString(16).padStart(6,'0')+'" aria-label="'+a.name+'" title="'+a.name+'" class="'+(this.paint===i?'selected':'')+'">'+(this.paint===i?icon('check',16):'')+'</button>').join('')+'</div>'+
      (jobs.locked?'<p>Finish this trip before switching vehicles.</p>':driver.ride?'<p>Finish this ride before calling a vehicle.</p>':price>data.cash?'<p>Earn '+cash(price-data.cash)+' more through jobs and discoveries.</p>':
      '<div class="actions">'+action('takeCar',price?'Buy for '+cash(price):s.bus?'Drive bus':s.flight?'Fly helicopter':s.bike?'Ride now':current?'Call car':'Use this car','key',true)+'</div>')+
      '<small>'+(s.bus?'Stop and press O to open the doors. Try lines 7, 43 or 95 in Jobs.':s.flight?'Hold Shift to take off. Space descends. Land before getting out.':s.bike?'Use WASD to steer and Space to brake. F dismounts.':'Your car will meet you on a nearby street.')+'</small></div></div>';
    this.lang.apply(this.el.subPane);
    this.game.previewCar($('#carPreview'),this.model,this.paint);
    this.el.subPane.querySelector('.row.selected')?.scrollIntoView({block:'nearest'});
  }
  showHelp(){
    const list=[
      ['Controller',[['LS / RS','Move or steer / look around'],['A','Jump, handbrake or descend in a helicopter'],['X / Y','Interact / enter or exit'],['RT','Sprint, boost or climb in a helicopter'],['RT / LT','Accelerate, brake and reverse'],['RB','Pedal faster on a bicycle'],['LB / RB','Slide left or right'],['↑','Personal flight or headlights'],['A / B','Climb or descend in flying mode'],['L3 / R3','Horn / cycle camera'],['B','Look behind you'],['← / →','Postcard / bus doors'],['View / ↓','City map or jobs'],['Menu','Pause or resume']]],
      ['Controller menus',[['D-pad / LS','Move selection'],['A / B','Select / resume'],['LB / RB','Switch tabs'],['RS','Scroll']]],
      ['On foot',[['W A S D','Move relative to the camera'],['Shift','Sprint'],['Space','Jump'],['A / D · E','Aim and shoot a penalty. F steps away.'],['F','Enter a nearby stopped vehicle'],['E','Interact, deliver, take a photo or board a train']]],
      ['Driving',[['W / S','Accelerate, brake and reverse'],['A / D','Steer'],['Space','Handbrake'],['F','Park and exit'],['H','Sound the horn'],['O','Open or close bus doors'],['L','Toggle headlights'],['X','Look behind you'],['R','Return to the nearest road']]],
      ['Two wheels',[['G','Choose a motorcycle, bicycle or scooter'],['W / S','Ride forward, brake and roll back'],['Shift','Pedal faster on a bicycle'],['F','Mount or dismount']]],
      ['Helicopter',[['W / S','Fly forward or back'],['A / D','Turn the helicopter'],['Q / E','Slide left or right'],['Shift','Lift off or climb'],['Space','Descend and land'],['F','Exit when landed']]],
      ['Food & shops',[['M','Find places to eat or shop'],['E','Enter a shop, order or check out'],['F','Return to the street'],['R','Back to the door']]],
      ['Around town',[['E','Board a train or ride the funicular'],['E','Check in, choose a room or rest at a bed'],['E','Use a gym machine or complete a rep'],['Space','Hold to train continuously'],['E','Refuel or recharge at a pump']]],
      ['Cheats',[['Esc','Open Settings and select Cheats'],['Y','Toggle personal flight outdoors'],['Space / Q','Climb or descend in flying mode'],['Shift','Boost while flying']]],
      ['Camera & city',[['Mouse','Move the mouse to look around'],['Click','Capture the pointer for continuous turns'],['N','Switch between mouse look and dragging'],['← → / ↑ ↓','Turn or tilt the camera'],['C','Cycle camera views'],['Wheel','Adjust chase distance'],['M / J','City map or jobs'],['G','Garage'],['K','Character'],['Tab','Hold for the HUD'],['U','Dynamic HUD'],['P','Take a postcard'],['T','Cycle radio stations'],['B','Toggle sound'],['Esc','Pause or resume']]],
    ];
    this.el.subPane.innerHTML='<div class="single scroll"><div class="eyebrow">Quick guide</div><h2>Controls</h2><p>Follow the gold marker for the active job. Discover landmarks for cash, then visit the garage to unlock new vehicles.</p><div class="keyGroups">'+list.map(([name,items])=>'<div><h3>'+name+'</h3>'+items.map(([a,b])=>'<div class="keyLine"><kbd>'+a+'</kbd><span>'+b+'</span></div>').join('')+'</div>').join('')+'</div><p>On touchscreens, drag the left pad to move or steer. Swipe anywhere on the city to look around. Tap the minimap to plan a trip.</p><div class="actions">'+action('resume','Resume game','play',true)+'</div></div>';
  }
  cheats(){showCheats(this,action)}
  options(focus,hudFocus){
    const {data}=this.game;
    const scroll=this.el.subPane.querySelector('.preferences')?.scrollTop||0;
    const toggle=(key,name,on,disabled=false)=>'<button data-action="'+key+'" class="setting" aria-pressed="'+on+'"'+(disabled?' disabled aria-disabled="true"':'')+'><span>'+name+'</span><b class="'+(on?'on':'off')+'">'+(on?'On':'Off')+'</b></button>';
    const select=(key,name,options)=>'<label class="setting"><span>'+name+'</span><span class="selectWrap">'+
      '<select data-setting="'+key+'">'+options.map(([value,label,on])=>'<option value="'+value+'"'+(on?' selected':'')+'>'+label+'</option>').join('')+'</select>'+
      icon('chevron',13)+'</span></label>';
    const pill=(prefix,id,label,on,extra='')=>'<button class="action preset'+(on?' strong':'')+'" data-action="'+prefix+id[0].toUpperCase()+id.slice(1)+'" aria-pressed="'+on+'"'+extra+'>'+label+'</button>';
    const preset=graphicsPreset(data),weather=data.weather||'clear',time=normaliseTime(data.clock),timeActive=timePresetAt(time);
    const expanded=this.el.subPane.querySelector('.advancedGraphics')?.open;
    const advanced=Object.entries(ADVANCED).map(([key,[name,...labels]])=>
      select(key,name,labels.map((label,i)=>[i,label,i===data[key]])));
    const suggested=PRESET_LABELS[this.game.suggested];
    const presets=PRESET_ORDER.map(id=>pill('preset',id,PRESET_LABELS[id],preset===id)).join('');
    const weatherPills=WEATHER_ORDER.map(id=>pill('weather',id,WEATHER_LABELS[id],weather===id)).join('');
    const timePills=TIME_PRESETS.map(p=>pill('time',p.id,p.label,timeActive?.id===p.id,' title="'+clockText(p.time)+'"')).join('')+
      '<button class="action preset customTime'+(timeActive?'':' strong')+'" data-action="clock" aria-pressed="'+!timeActive+'">'+icon('clock',14)+'<span>Custom</span>'+(timeActive?'':'<b>'+clockText(time)+'</b>')+'</button>';
    const software=!!this.game.software,postSupported=!!this.game.post?.supported;
    const note=software?'Software rendering keeps shadows and lighting effects off.':postSupported?'':'Lighting effects are unavailable on this device.';
    const saveNote=!this.game.store||this.game.saved===false?'Browser storage is unavailable. Progress lasts until you close this game.':'Your location, job progress, money and cars save in this browser.';
    const shortcuts=this.game.inMainMenu?action('welcome','Main menu','home',true)+action('full','Fullscreen','full'):
      action('resume','Resume','play',true)+action('full','Fullscreen','full')+action('cheats','Cheats','cheats')+
      action('postcard','Save postcard','camera')+action('album','Postcard album','photo')+action('recover','Return to road','restart')+action('home','Back to the arch','home')+
      action('welcome','Return to main menu','arrow');
    this.el.subPane.innerHTML='<div class="preferences scroll"><aside class="pauseRail"><div class="eyebrow">'+
      (this.game.inMainMenu?icon('settings',16)+' Settings':icon('pause',16)+' Paused')+'</div><div class="quickBar">'+shortcuts+
      '</div></aside><div class="preferencesBody"><nav class="sectionLinks">'+
      ['Gameplay','HUD','Graphics','General &amp; controls'].map((name,i)=>'<button data-section="'+i+'">'+name+'</button>').join('')+'</nav>'+
      '<section class="settingsSection gameplaySection"><h3>Gameplay</h3>'+
      '<div class="presetRow"><span>Weather</span><div class="presets">'+weatherPills+'</div></div>'+
      '<div class="presetRow"><span>Time of day</span><div class="presets">'+timePills+'</div></div>'+
      '<div class="optionsGrid settingsGrid"><div>'+
      toggle('cycle','Time of day cycle',data.cycle)+
      toggle('pins','Route guidance',data.pins)+
      '</div><div>'+
      select('activity','Street activity',ACTIVITY_ORDER.map(id=>[id,ACTIVITY_LABELS[id],data.activity===id]))+
      '</div></div>'+
      '<div class="settingsSub"><h4>HUD</h4><p class="settingsHint">The minimap stays on screen. Other details appear as you play and fade when idle. Hold Tab to check everything, or tap the scene to bring back the controls.</p>'+
      this.display.controlsHTML('h5',true)+'</div></section>'+
      '<section class="settingsSection graphicsSection"><h3>Graphics</h3><div class="presetRow"><span>Preset</span><div class="presets">'+presets+(preset==='custom'?'<b class="customPreset">Custom</b>':'')+'</div></div>'+
      '<div class="optionsGrid settingsGrid"><div>'+
      select('quality','World detail',[['high','High',!data.low],['standard','Standard',data.low]])+
      select('renderScale','Render resolution',RENDER_SCALES.map(scale=>[String(scale),Math.round(scale*100)+'%',scale===data.renderScale]))+'</div><div>'+
      toggle('shadows','Shadows',!software&&data.shadows,software)+
      toggle('effects','Lighting effects',!software&&postSupported&&data.effects,software||!postSupported)+'</div></div>'+
      (suggested?'<p class="settingsHint"><span>Suggested preset</span> · <strong>'+suggested+'</strong></p>':'')+
      '<details class="advancedGraphics"'+(expanded?' open':'')+'><summary>Advanced graphics</summary>'+
      '<div class="optionsGrid settingsGrid"><div>'+advanced.slice(0,5).join('')+'</div><div>'+advanced.slice(5).join('')+'</div></div>'+
      '<p class="settingsHint">Ambient occlusion and anti-aliasing require lighting effects.</p></details>'+
      (note?'<p class="graphicsNote">'+note+'</p>':'')+'</section>'+
      '<section class="settingsSection generalSection"><h3>General &amp; controls</h3><div class="optionsGrid settingsGrid"><div><h5>General</h5>'+
      select('language','Language',[['en','English',!this.lang.pt],['pt','Português',this.lang.pt]])+
      toggle('sound','Sound',!data.muted)+
      select('radio','Radio (T)',stations.map(({id,name})=>[id,name,id===data.radio]))+
      '<div class="rangeRow"><label class="setting" for="radioVolume"><span>Radio volume</span><output for="radioVolume" id="radioLevel">'+Math.round(data.radioVolume*100)+'%</output></label>'+
      '<input id="radioVolume" type="range" min="0" max="100" step="5" value="'+Math.round(data.radioVolume*100)+'"></div>'+
      '<p>'+saveNote+'</p></div><div><h5>Controls</h5>'+
      toggle('mouseLook','Mouse look',data.mouseLook)+
      '<div class="rangeRow"><label class="setting" for="sensitivity"><span>Mouse sensitivity</span><output id="sensitivityValue" for="sensitivity">'+Math.round(data.sensitivity*100)+'%</output></label>'+
      '<input aria-label="Mouse sensitivity" id="sensitivity" type="range" min="50" max="165" step="5" value="'+Math.round(data.sensitivity*100)+'">'+
      '<div class="scale"><span>50%</span><span>165%</span></div></div>'+
      toggle('vibration','Controller vibration',data.vibration)+
      (data.vibration?'<button class="setting" data-action="connectUSB"><span>Connect DualSense USB</span><b>'+icon('chevron',13)+'</b></button>'+
        '<p id="rumbleStatus" role="status" hidden></p>':'')+
      '</div></div></section>'+
      '<details><summary>About the city &amp; credits</summary><p>Explore Braga and TecMaia in a stylised open world. The streets, buildings and terrain draw on geographic data. Slopes, access and interiors are simplified for play.</p>'+
      '<p><strong>Radio</strong> · Kevin MacLeod (incompetech.com) · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · '+
      stations.flatMap(s=>s.tracks).filter(t=>t.artist==='Kevin MacLeod').map(t=>
        '<a target="_blank" rel="noopener" href="https://incompetech.com/music/royalty-free/index.html?isrc='+t.file+'">'+esc(t.title)+'</a>').join(' · ')+
      '. <span>Volume normalized and converted to Opus.</span></p>'+
      '<p><a target="_blank" rel="noopener" href="https://snig.dgterritorio.gov.pt/rndg/srv/api/records/96d83932-f957-40d6-a2ea-3a25751c4b2d">Fonte: Direção-Geral do Território (DGT)</a> · Ortofotos 25 cm, Portugal Continental 2025 · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Roofs, kerbs and planting interpreted and simplified for play.</p>'+
      '<p>TecMaia · <a target="_blank" rel="noopener" href="https://mapterhorn.com/attribution/#pt">Direção-Geral do Território (DGT) · Mapterhorn</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Elevation samples resampled and graded for the park roads, courtyards and sports fields.</p>'+
      '<p><a target="_blank" rel="noopener" href="https://eubucco.com/data/download/v0.2">EUBUCCO v0.2 · Norte</a> (ODbL) · Supplemental floor counts are estimates.</p>'+
      '<p>Map data © <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> (ODbL), via OpenStreetMap France. Additional building footprints © Microsoft, CDLA Permissive 2.0. Elevation from Mapzen Terrain Tiles, including European Union Copernicus EU-DEM. Landmark research from <a target="_blank" rel="noopener" href="https://visitbraga.travel/">Visit Braga</a>. Built with Three.js, Earcut and fflate. Manrope, Barlow Condensed and Hind fonts licensed under the SIL OFL.</p>'+
      '<div class="actions">'+action('licenses','License texts','save')+action('database','Map database','save')+'</div></details></div></div>';
    const preferences=this.el.subPane.querySelector('.preferences');
    const sections=preferences.querySelectorAll('.settingsSection,.settingsSub');
    const links=preferences.querySelectorAll('[data-section]');
    links.forEach((link,i)=>link.onclick=()=>sections[i].scrollIntoView({block:'start'}));
    preferences.onscroll=()=>{
      const top=preferences.querySelector('.sectionLinks').getBoundingClientRect().bottom+24;
      let active=0;
      sections.forEach((section,i)=>{if(section.getBoundingClientRect().top<=top)active=i});
      if(preferences.scrollTop+preferences.clientHeight>=preferences.scrollHeight-1)active=sections.length-1;
      links.forEach((link,i)=>link.setAttribute('aria-current',i===active?'location':'false'));
    };
    this.lang.apply(this.el.subPane);
    for(const field of this.el.subPane.querySelectorAll('select[data-setting]')){
      field.onchange=()=>this.setting(field.dataset.setting,field.value);
    }
    const volume=this.el.subPane.querySelector('#radioVolume');
    volume.oninput=()=>{
      this.game.data.radioVolume=volume.valueAsNumber/100;
      this.el.subPane.querySelector('#radioLevel').textContent=volume.value+'%';
    };
    volume.onchange=()=>this.game.save();
    const sensitivity=this.el.subPane.querySelector('#sensitivity');
    if(sensitivity){
      const output=this.el.subPane.querySelector('#sensitivityValue');
      const show=()=>{
        const value=Math.round(this.game.data.sensitivity*100)+'%';
        output.textContent=value;sensitivity.setAttribute('aria-valuetext',value);
      };
      sensitivity.oninput=()=>{this.game.data.sensitivity=sensitivity.valueAsNumber/100;show()};
      sensitivity.onchange=()=>{
        this.game.data.sensitivity=sensitivity.valueAsNumber/100;
        show();this.game.save();this.game.audio.cue('click');
      };
      show();
    }
    preferences.scrollTop=scroll;
    preferences.onscroll();
    if(focus)this.el.subPane.querySelector('[data-action="'+focus+'"],[data-setting="'+focus+'"]')?.focus({preventScroll:true});
    else if(hudFocus)this.el.subPane.querySelector('[data-hud="'+hudFocus+'"]')?.focus({preventScroll:true});
  }
  setting(key,value){
    const g=this.game,s=g.data;
    if(key==='language'){this.language(value);return}
    if(key==='radio'){
      s.radio=value;g.save();return;
    }
    if(key==='activity'){
      s.activity=activityLevel(value);
      g.traffic?.reset();
      g.save();g.audio.cue('click');this.options(key);return;
    }
    if(key==='quality')s.low=value==='standard';
    else if(Object.hasOwn(ADVANCED,key))s[key]=Number(value);
    else if(key==='renderScale')s.renderScale=Number(value);
    else return;
    g.applyGraphics();g.save();g.audio.cue('click');
    this.options(key);
  }
  timeSettings(focus){
    const {data}=this.game,c=this.el.subPane;
    const scroll=c.querySelector('.scroll')?.scrollTop||0;
    const time=normaliseTime(data.clock),active=timePresetAt(time);
    const presets=TIME_PRESETS.map(p=>{
      const on=active?.id===p.id;
      return '<button class="action preset'+(on?' strong':'')+'" data-action="time'+p.id[0].toUpperCase()+p.id.slice(1)+'" data-time="'+p.time+'" aria-pressed="'+on+'"><span>'+p.label+'</span><b>'+clockText(p.time)+'</b></button>';
    }).join('');
    c.innerHTML='<div class="single scroll timeSettings"><div class="eyebrow">'+icon('clock',16)+' Settings</div><h2>Time of day</h2>'+
      '<p class="settingsHint">Choose a preset or slide to any time of day. Choosing a time turns the day and night cycle off.</p>'+
      '<div class="presets timePresets">'+presets+'</div>'+
      '<div class="timeSlider"><label class="setting" for="timeRange"><span>Custom time</span><output id="timeValue" for="timeRange">'+clockText(time)+'</output></label>'+
      '<input id="timeRange" type="range" min="0" max="1439" step="1" value="'+time+'" aria-label="Custom time">'+
      '<div class="scale"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:59</span></div></div>'+
      '<div class="actions">'+action('backOptions','Back to settings','settings')+action('resume','Resume game','play',true)+'</div></div>';
    this.lang.apply(c);
    const range=c.querySelector('#timeRange'),value=c.querySelector('#timeValue'),buttons=[...c.querySelectorAll('.timePresets [data-time]')];
    const show=minutes=>{
      value.textContent=clockText(minutes);
      range.value=String(minutes);
      range.setAttribute('aria-valuetext',value.textContent);
      const match=timePresetAt(minutes);
      for(const button of buttons){
        const on=Number(button.dataset.time)===match?.time;
        button.classList.toggle('strong',on);button.setAttribute('aria-pressed',String(on));
      }
    };
    const apply=minutes=>{data.clock=minutes;data.cycle=false;show(minutes)};
    range.oninput=()=>apply(normaliseTime(range.valueAsNumber));
    range.onchange=()=>{apply(normaliseTime(range.valueAsNumber));this.game.save();this.game.audio.cue('click')};
    show(time);
    const scroller=c.querySelector('.scroll');if(scroller)scroller.scrollTop=scroll;
    if(focus)c.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true});
  }
  language(value){
    const {data}=this.game;
    data.language=value==='pt'||value==='en'?value:this.lang.pt?'en':'pt';
    document.documentElement.lang=this.lang.pt?'pt-PT':'en';
    this.refresh();this.open('pause');
    this.lang.apply(this.ui);
    this.game.save();
    this.el.subPane.querySelector('[data-setting="language"]')?.focus({preventScroll:true});
  }
  select(place,center=true){
    if(!place)return;
    const {driver,jobs}=this.game;
    const c=this.el.placeCard;
    this.map.focus=this.selection=place;
    if(center&&place.sections)this.map.focusStreet(place);
    else if(center)this.map.center(place,this.map.w.boundary?Math.max(this.map.fitZoom,2.4):1.24);else this.map.draw();
    this.el.places.querySelectorAll('button').forEach(b=>b.classList.toggle('selected',b.dataset.place===place.id));
    const routed=jobs.pin?.id===place.id&&place.id!=='custom';
    let travel=place.id!=='custom'&&!jobs.locked&&!driver.ride;
    const hub=place.hub||place.id;
    const shops=this.directory.food.hubs.get(hub);
    const local=shops&&shops.length>(place.business?1:0)?
      '<button class="action" data-hub="'+esc(hub)+'">'+icon('food',15)+'<span>'+(shops.some(v=>v.service)?'Businesses here':'Food here')+'</span> <b>'+shops.length+'</b></button>':'';
    c.hidden=false;
    const range=this.map.local?' · '+metres(distance(driver.position,place)):'';
    c.innerHTML=btn('unselect','close','Close place')+'<div class="eyebrow">'+esc(place.category)+range+'</div><h3>'+esc(place.name)+'</h3><p>'+esc(place.info)+'</p><div class="actions">'+
      (jobs.locked||!this.map.local?'':action(routed?'unpin':'route',routed?'Clear route':jobs.step&&distance(jobs.step.point,place)<1?'Follow job':'Set waypoint','route',true))+(travel?action('travel','Fast travel','turn',!this.map.local):'')+local+'</div>'+
      (jobs.locked?'<small>Complete the current route or choose Free roam.</small>':'');
    this.lang.apply(c);
  }
  unselect(){this.map.focus=this.selection=null;this.el.placeCard.hidden=true;this.placeList();this.map.draw()}
  morePlaces(){
    const {driver,jobs,visits}=this.game,c=this.el;
    const list=this.results.slice(this.moreFrom,this.moreFrom+60);
    this.moreFrom+=list.length;
    const items=list.map(l=>{
      const visited=l.business?visits?.seen.has(l.source):jobs.visits.has(l.id);
      const glyph=placeGlyph(l);
      const detail=l.business?esc(l.line):esc(l.category);
      const range=this.map.local?metres(distance(driver.position,l)):icon('chevron',15);
      const row='<span style="--symbol:'+glyphColor(glyph)+'" class="rowIcon '+(visited?'visited':l.group||'')+'">'+glyphSVG(glyph,19)+'</span><span><b>'+esc(l.name)+'</b><small>'+detail+'</small></span><i>'+range+'</i>';
      return '<button class="row" data-place="'+esc(l.id)+'">'+row+'</button>';
    });
    c.places.insertAdjacentHTML('beforeend',items.join(''));
    if(this.lang.pt)for(let child of Array.from(c.places.children).slice(-items.length))this.lang.apply(child);
  }
  placeList(){
    const {regions,jobs,driver}=this.game,c=this.el;
    const {places,stops}=regions[this.map.w.region],local=this.map.local;
    const filter=c.search.value.trim();
    const discover=!filter&&this.group==='all'&&!this.hub;
    const origin=local?driver.position:places[0];
    this.results=discover&&!local?stops:this.hub?this.directory.food.hubs.get(this.hub)||[]:this.directory.search(filter,origin,this.group);
    this.moreFrom=0;
    for(const node of c.mapFilters.children)node.setAttribute('aria-pressed',String(node.dataset.group===this.group&&!this.hub));
    this.map.results=discover?null:this.results;
    fill(c.totalSites,discover?places.filter(p=>jobs.visits.has(p.id)).length+' / '+places.length:String(this.results.length));
    c.places.innerHTML=(this.hub?'<button data-group="all" class="hubBack">'+icon('leftTurn',16)+esc(this.directory.find(this.hub)?.name||'Braga')+'</button>':'')+
      (local&&discover&&jobs.pin?action('unpin','Clear waypoint','close'):'')+
      (local&&discover&&jobs.step?'<button class="row jobPlace" data-action="missionMap"><span class="rowIcon">'+glyphSVG(jobGlyph(jobs))+'</span><span><b>'+esc(jobs.step.name)+'</b><small>Active job</small></span><i>'+metres(distance(driver.position,jobs.step.point))+'</i></button>':'')+
      (!this.results.length?'<p class="empty">No places found.</p>':'');
    this.lang.apply(c.places);
    this.morePlaces();
  }
}

