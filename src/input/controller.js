import {connectDualSense} from './dualsense.js';

// Standard Gamepad API layout, using Xbox labels in the HUD.
function stick(axes,i){
  const x=axes[i]||0,y=axes[i+1]||0,r=Math.hypot(x,y);
  if(r<=.18)return [0,0];
  const scale=Math.min(1,(r-.18)/.82)/r;
  return [x*scale,y*scale];
}

export function sample(pad,driver){
  const [x,y]=stick(pad.axes,0),[pan,tilt]=stick(pad.axes,2);
  const held=i=>pad.buttons[i]?.pressed?1:0;
  const trigger=i=>Math.max(0,((pad.buttons[i]?.value??held(i))-.05)/.95);
  const flight=driver.driving&&driver.car.spec.flight,road=driver.driving&&!flight;
  let buttons=0;
  for(let i=0;i<16;i++)buttons|=held(i)<<i;
  return {
    buttons,x,y,
    forward:road?trigger(7):Math.max(0,-y),back:road?trigger(6):Math.max(0,y),
    turn:x,pan,tilt:-tilt,brake:held(0),
    sprint:road?held(5):held(7),
    descend:driver.flying?held(1):0,
    strafe:flight?held(5)-held(4):0
  };
}

export function action(pressed,driver){
  const commands=[
    driver.driving||driver.flying?null:'jump',driver.driving?'lookback':null,
    'use','vehicle',null,null,null,null,'map','pause','horn','camera',
    driver.driving?'lights':'toggleFlight','jobs','postcard','doors'
  ];
  return commands.find((cmd,i)=>cmd&&(pressed&(1<<i)));
}

function focus(node){
  node?.focus({preventScroll:true});
  node?.scrollIntoView({block:'nearest',inline:'nearest'});
}

// Follow the rendered rows, including wrapped colour palettes on small screens.
function wardrobeMove(pane,current,dir,horizontal){
  if(current.hasAttribute('data-category')&&horizontal&&dir>0){
    current.click();
    return pane.querySelector('.wardrobeFields .selected');
  }
  if(!current.hasAttribute('data-feature'))return;
  const rect=current.getBoundingClientRect();
  const options=[...pane.querySelectorAll('[data-feature]')];
  if(horizontal){
    const next=options[options.indexOf(current)+dir];
    if(next?.getBoundingClientRect().top===rect.top)return next;
    if(dir<0)return pane.querySelector('[data-category][aria-pressed=true]');
    return;
  }
  if(dir<0)options.reverse();
  let best,distance=Infinity,row;
  for(const option of options){
    const box=option.getBoundingClientRect();
    if((box.top-rect.top)*dir<=0)continue;
    if(row!==undefined&&box.top!==row)break;
    row=box.top;
    const dx=Math.abs(box.left+box.width/2-rect.left-rect.width/2);
    if(dx<distance){best=option;distance=dx}
  }
  return best||pane.querySelector(dir>0?'[data-pose="apply"]':'[data-category][aria-pressed=true]');
}

export class Controller {
  constructor(){
    this.state={};this.buttons=0;this.direction=0;
  }
  async connectUSB(){
    const motor=await connectDualSense(navigator.hid);
    if(typeof motor==='string')return motor;
    this.stopRumble();
    this.usb=motor;
    return 'DualSense USB connected.';
  }
  async rumble(duration,strongMagnitude,weakMagnitude){
    if(this.usb&&!this.usb.device.opened)this.usb=null;
    const motor=this.usb||this.motor;
    const pulse=this.pulseMotor||(motor?.pulse?motor:null);
    if(!motor?.playEffect&&!pulse)return this.index===undefined?'No controller detected':'Vibration unavailable';
    const request=this.request={};
    if(motor?.playEffect){
      try{
        const result=await motor.playEffect('dual-rumble',{startDelay:0,duration,strongMagnitude,weakMagnitude});
        if(result==='preempted')return 'Vibration interrupted';
        if(result==='complete'||result===true)return 'Browser reported success';
      }catch{} // Try the legacy pulse API if the browser exposes both.
    }
    if(this.request!==request)return 'Vibration interrupted';
    if(pulse){
      try{
        const ok=await pulse.pulse(Math.max(strongMagnitude,weakMagnitude),duration);
        if(ok)return 'Browser reported success';
      }catch{}
    }
    return 'Vibration request failed';
  }
  stopRumble(){
    this.request=null;
    for(const motor of new Set([this.usb,this.motor,this.pulseMotor])){
      if(!motor)continue;
      try{
        const reset=motor.reset?motor.reset():motor.pulse?.(0,0);
        reset?.catch?.(()=>{});
      }catch{}
    }
  }
  poll(input,now){
    if(this.disabled||!navigator.getGamepads)return;
    let pad;
    if(!document.hidden&&document.hasFocus()){
      try{pad=navigator.getGamepads().find(p=>p?.connected&&p.mapping==='standard')}
      catch{this.disabled=true} // Embedded pages may deny the Gamepad API.
    }
    if(!pad){
      if(this.index!==undefined){
        this.stopRumble();this.motor=this.pulseMotor=null;
        this.index=undefined;this.state={};this.buttons=this.direction=0;
        input.controllerHints(false);
      }
      return;
    }
    const game=input.game,s=sample(pad,game.driver);
    if(this.index!==undefined&&this.index!==pad.index)this.stopRumble();
    this.motor=pad.vibrationActuator||pad.hapticActuators?.[0];
    this.pulseMotor=pad.hapticActuators?.find(m=>m?.pulse);
    const pressed=s.buttons&~(this.index===pad.index?this.buttons:0);
    this.index=pad.index;this.buttons=s.buttons;
    if(pressed||s.x||s.y||s.pan||s.tilt||s.forward||s.back)input.controllerHints(true);
    if(game.hud.screen){
      this.state={};
      if(input.usingController)this.menu(game,s,pressed,now);
      return;
    }
    this.direction=0;
    this.state=s;
    if(pressed){
      game.audio.unlock();
      game.hud.display.touch();
      const cmd=action(pressed,game.driver);
      if(cmd)game.command(cmd);
    }
  }
  menu(game,s,pressed,now){
    const {screen,el}=game.hud;
    const hit=i=>pressed&(1<<i);
    if(hit(1)||hit(9)||hit(8)&&screen==='map'){game.command('pause');return}
    if(screen!=='counter'&&(hit(4)||hit(5))){
      const tabs=[...el.tabs.children],i=tabs.findIndex(t=>t.classList.contains('chosen'));
      tabs[(Math.max(0,i)+(hit(5)?1:-1)+tabs.length)%tabs.length].click();
      return;
    }
    const pane=screen==='counter'?el.counterPane:screen==='map'?el.mapPane:el.subPane;
    const current=document.activeElement;
    if(s.tilt){
      const scroll=screen==='character'?pane.querySelector('.wardrobeFields'):current?.closest('.scroll')||pane.querySelector('.scroll');
      if(scroll)scroll.scrollTop-=s.tilt*12;
    }
    const dir=s.buttons&((1<<13)|(1<<15))||s.y>.55||s.x>.55?1:
      s.buttons&((1<<12)|(1<<14))||s.y<-.55||s.x<-.55?-1:0;
    const move=dir&&(dir!==this.direction||now>=this.repeat);
    if(move)this.repeat=now+(dir===this.direction?115:360);
    this.direction=dir;
    if(!move&&!hit(0)&&pane.contains(current))return;
    const items=()=>[...pane.querySelectorAll('button:enabled,summary,input[type=range],select:enabled')].filter(n=>n.getClientRects().length);
    const nodes=items(),i=nodes.indexOf(current);
    if(!nodes.length)return;
    if(i<0){focus(nodes[dir<0?nodes.length-1:0]);return}
    const horizontal=Math.abs(s.x)>.55||s.buttons&(3<<14);
    if(hit(0)){
      // Native select popups are not usable with a gamepad; left and right change the value.
      if(current.tagName!=='SELECT')current.click();
      if(game.hud.screen!==screen)return;
      if(current.hasAttribute('data-category')){
        focus(pane.querySelector('.wardrobeFields .selected'));return;
      }
      if(current.hasAttribute('data-section')){
        const section=pane.querySelectorAll('.settingsSection,.settingsSub')[current.dataset.section];
        focus(section.querySelector('button:enabled,select:enabled'));return;
      }
      const target=current.dataset.place?'#placeCard [data-action="route"],#placeCard [data-action="unpin"],#placeCard [data-action="travel"]':
        current.dataset.job?'[data-action="takeJob"]':current.dataset.model!==undefined?'[data-action="takeCar"]':null;
      const updated=items();
      focus((target&&pane.querySelector(target))||updated[i]||updated[0]);
    }else if(screen==='character'){
      focus(wardrobeMove(pane,current,dir,horizontal)||nodes[(i+dir+nodes.length)%nodes.length]);
    }else if((current.type==='range'||current.tagName==='SELECT')&&horizontal){
      if(current.tagName==='SELECT'){
        const count=current.options.length;
        current.selectedIndex=Math.max(0,Math.min(count-1,current.selectedIndex+(dir>0?1:-1)));
      }else current.stepUp(dir);
      current.dispatchEvent(new Event('input',{bubbles:true}));
      current.dispatchEvent(new Event('change',{bubbles:true}));
    }else focus(nodes[(i+dir+nodes.length)%nodes.length]);
  }
}
