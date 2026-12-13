import {icon} from './icons.js';

// Values here are stored with the player profile. The radar is deliberately
// outside the list of switchable elements, so it remains a way into the menu.
const toggles=[
  ['jobs','Job objectives'],['details','Time and balance'],['labels','Street names'],
  ['hints','Control hints'],['speed','Speedometer'],['flight','Personal flight instruments'],['guidance','Route indicators'],
  ['actions','Interaction prompts'],['notices','Notifications']
];
const modes=[
  ['size','Minimap size',['Small','Medium','Large']],
  ['north','Minimap orientation',['Follow camera','North up']],
  ['dots','Landmark icons',['Off','On']],
  ['delay','Fade after',['2 s','4 s','7 s']]
];
const seconds=[2,4,7];
export function displaySettings(v={}){
  const cfg={};
  for(let [k,,values] of modes){
    cfg[k]=Number.isInteger(v?.[k])&&values[v[k]]!==undefined?v[k]:k==='north'?0:1;
  }
  for(const [k] of toggles)cfg[k]=v?.[k]!==false;
  return cfg;
}
function reveal(node,on){
  if(node&&node.classList.contains('faded')===!!on)node.classList.toggle('faded',!on);
}
export class Display{
  constructor(hud){
    this.h=hud;this.g=hud.game;
    const c=hud.el;
    this.tools=c.play.querySelector('.tools');this.tag=c.play.querySelector('.mapKey');
    this.wallet=this.g.data.cash;this.motion=-10;this.action=-10;this.newRoad=-10;
    this.controls=-10;this.reward=-10;this.summary=-10;
    this.update();
    this.wake();
    c.subPane.addEventListener('click',e=>{
      const btn=e.target.closest('button[data-hud]');
      if(!btn)return;
      const name=btn.dataset.hud;
      const cfg=this.cfg,m=modes.find(v=>v[0]===name);
      if(name==='reset')this.g.data.hud=displaySettings();
      else if(name==='minimal'){
        for(let [key] of toggles)cfg[key]=false;
      }else if(m)cfg[name]=(cfg[name]+1)%m[2].length;
      else if(toggles.some(([key])=>key===name))cfg[name]=!cfg[name];
      else return;
      this.update();this.g.save();
      if(c.subPane.querySelector('.hudSettings'))this.settings(name);
      else this.h.options(null,name);
    });
  }
  update(){
    this.cfg=this.g.data.hud=displaySettings(this.g.data.hud);
    this.h.el.play.dataset.size=['small','medium','large'][this.cfg.size];
    this.h.radar.north=!!this.cfg.north;
    this.h.radar.landmarks=!!this.cfg.dots;
    this.h.radar.next=0;
  }
  wake(){this.summary=this.g.t}
  change(){this.objective=this.controls=this.g.t}
  touch(){this.controls=this.g.t}
  draw(t){
    const c=this.h.el,g=this.g,d=g.driver,j=g.jobs,o=this.cfg,i=g.input;
    const delay=seconds[o.delay],held=i.keys.has('Tab');
    const active=g.visits?.active?g.visits.player.v>.18:d.driving?Math.abs(d.car.speed)>.35||Math.abs(d.car.vertical||0)>.19:d.p.v>.18||d.jump>.05||d.flying&&d.p.airSpeed>.18;
    if(active||i.drag||d.ride||i.pad!==null&&i.pad!==undefined||i.keys.size)this.motion=t;
    if(this.lastPrompt!==this.h.lastText){this.lastPrompt=this.h.lastText;this.action=t}
    if(this.lastRoad!==c.roadName.textContent){this.lastRoad=c.roadName.textContent;this.newRoad=t}
    if(this.wallet!==g.data.cash){this.wallet=g.data.cash;this.reward=t}
    const recent=when=>t-when<delay;
    const all=held||recent(this.summary);
    const visible=(flag,condition)=>held||flag&&(all||condition);
    const dial=(d.driving||d.flying)&&visible(d.flying?o.flight:o.speed,active||recent(this.controls)||recent(this.motion));
    const timed=!!this.h.race,playing=g.football.active||!!g.visits.activities.work;
    const job=visible(o.jobs,timed||recent(this.objective));
    const info=visible(o.details,recent(this.reward));
    const guidance=visible(o.guidance,timed||recent(this.motion)||recent(this.objective));
    const usable=visible(o.actions,playing||recent(this.motion)||recent(this.action)||!!d.ride);
    const controls=all||playing||recent(this.controls)||i.touch&&recent(this.motion);
    reveal(c.topleft,job&&(!g.visits.activities.work||held));
    reveal(this.tools,info);
    reveal(this.tag,all&&o.hints);
    reveal(c.roadLabel,visible(o.labels,recent(this.newRoad)));
    reveal(c.hints,playing||visible(o.hints,recent(this.controls)));
    reveal(c.dial,dial);
    reveal(c.aim,guidance);
    reveal(c.directions,guidance);
    reveal(c.interact,usable||i.touch&&controls);
    reveal(c.touch,controls);
    for(let n of [c.toast,c.discovery,c.newCard])reveal(n,held||o.notices);
    reveal(c.finish,o.notices||held);
    c.play.classList.toggle('hasInfo',info||job);
    c.play.classList.toggle('hasLabels',visible(o.labels,recent(this.newRoad))||dial||playing||controls&&(o.hints||i.touch));
    this.worldGuide=guidance;
  }
  controlsHTML(headingTag='h3',includeViewBtn=false){
    const c=this.cfg;
    const selection=(key,title,val,isBool)=>'<button data-hud="'+key+'" class="setting"'+(isBool?' aria-pressed="'+c[key]+'"':'')+'><span>'+title+'</span><b class="'+(isBool?c[key]?'on':'off':'')+'">'+val+(isBool?'':icon('chevron',14))+'</b></button>';
    return '<div class="optionsGrid hudGrid"><div><'+headingTag+'>Minimap and timing</'+headingTag+'>'+
      modes.map(([key,title,values])=>selection(key,title,values[c[key]],false)).join('')+
      '<div class="actions"><button class="action" data-hud="minimal">'+icon('locate',16)+'Minimap only</button><button class="action" data-hud="reset">'+icon('restart',16)+'Reset HUD</button>'+
      (includeViewBtn?'<button class="action" data-action="hud">'+icon('settings',16)+'Dynamic HUD</button>':'')+
      '</div></div>'+
      '<div><'+headingTag+'>Show when relevant</'+headingTag+'>'+toggles.map(([key,title])=>selection(key,title,c[key]?'On':'Off',true)).join('')+'</div></div>';
  }
  settings(focus){
    const el=this.h.el.subPane;
    const top=focus?el.querySelector('.scroll')?.scrollTop||0:0;
    el.innerHTML='<div class="single scroll hudSettings"><div class="eyebrow">'+icon('settings',15)+' Settings</div><h2>Dynamic HUD</h2>'+
      '<p>The minimap stays on screen. Other details appear as you play and fade when idle. Hold Tab to check everything, or tap the scene to bring back the controls.</p>'+
      this.controlsHTML('h3',false)+
      '<div class="actions"><button class="action" data-action="backOptions">'+icon('settings',16)+'Back to settings</button><button class="action strong" data-action="resume">'+icon('play',16)+'Back to Braga</button></div></div>';
    this.h.lang.apply(el);
    el.querySelector('.scroll').scrollTop=top;
    if(focus)el.querySelector('[data-hud="'+focus+'"]')?.focus({preventScroll:true});
  }
}
