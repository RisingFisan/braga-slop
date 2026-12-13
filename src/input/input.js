import {Controller} from './controller.js';

const bindings = {
  KeyY:'toggleFlight',KeyN:'mouseLook',KeyK:'character',KeyU:'hud',KeyM:'map',KeyJ:'jobs',KeyG:'garage',Escape:'pause',Backquote:'pause',KeyF:'vehicle',
  KeyO:'doors',KeyE:'use',KeyC:'camera',KeyV:'camera',KeyH:'horn',KeyR:'recover',KeyP:'postcard',KeyB:'sound',
  Slash:'help',KeyI:'help',F1:'help',Enter:'context',KeyX:'lookback',KeyL:'lights'
};
export class Input {
  constructor(game){
    this.game=game;this.keys=new Set();this.bufferJump=false;
    this.controller=new Controller();this.usingController=false;
    this.taps=new WeakSet();
    this.touch=matchMedia('(pointer:coarse)').matches;
    this.joy={x:0,z:0};this.drag=null;this.pad=null;
    this.locked=false;this.relock=false;this.lookUntil=0;
    this.cursor();
    document.addEventListener('pointerlockchange',()=>{
      const locked=document.pointerLockElement===game.canvas;
      const escaped=this.locked&&!locked;
      this.locked=locked;
      if(locked&&(game.hud.screen||!game.data.mouseLook))this.unlock();
      else if(escaped&&!game.hud.screen&&!document.hidden)game.open('pause');
    });
    // With no lock (e.g. a restricted embed), mouse movement over the
    // scene still rotates the camera. Touch retains independent swipe input.
    addEventListener('mousemove',e=>{
      if(!game.data.mouseLook||game.hud.screen||game.football.active||game.driver.ride)return;
      if(!this.locked&&(e.target!==game.canvas||e.sourceCapabilities?.firesTouchEvents))return;
      if(!e.movementX&&!e.movementY)return;
      const rate=.00336*game.data.sensitivity;
      game.driver.look(e.movementX*rate,e.movementY*rate);
      this.lookUntil=performance.now()+147;
    });
    document.body.classList.toggle('touch',this.touch);
    addEventListener('keydown',e=>{
      this.controllerHints(false);
      if(e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.target.tagName==='INPUT'){
        if(e.target.type!=='range'&&e.code!=='Escape')return;
        if(e.target.type==='range'&&(e.code==='Space'||e.code==='Enter'||e.code.startsWith('Arrow')))return;
      }
      if(e.target.tagName==='SELECT'&&(e.code==='Space'||e.code==='Enter'||e.code.startsWith('Arrow')))return;
      if(e.code==='Tab'){
        if(!game.hud.screen){e.preventDefault();this.keys.add('Tab');game.hud.display.touch()}
        return;
      }
      if(e.target.closest?.('button,summary,a')&&(e.code==='Enter'||e.code==='Space'))return;
      game.audio.unlock();
      if(e.code==='KeyE'&&!game.hud.screen&&game.driver.driving&&game.driver.car.spec.flight&&
        (game.driver.car.airborne||game.jobs.step?.kind!=='base')){
        e.preventDefault();this.keys.add(e.code);return;
      }
      const cmd=bindings[e.code];
      if(cmd||e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();
      if(e.repeat)return;
      if(cmd){game.command(cmd);return}
      if(game.hud.screen)return;
      if(e.code==='Space'&&!game.driver.driving)this.bufferJump=true;
      this.keys.add(e.code);
    });
    addEventListener('keyup',e=>{this.keys.delete(e.code)});
    addEventListener('blur',()=>this.clear());
    addEventListener('pointerdown',e=>{
      this.controllerHints(false);
      if(!game.hud.screen){
        game.hud.display.touch();
        if(e.target===game.canvas)game.hud.display.wake();
      }
      if(e.pointerType==='touch'&&!this.touch){this.touch=true;document.body.classList.add('touch')}
      game.audio.unlock();
      if(game.hud.screen)return;
      // While a thumb holds the movement pad, the browser treats a second
      // finger as a gesture and suppresses the synthetic click that action
      // buttons normally wait for. Fire the touch HUD action on the press.
      const tap=e.target.closest?.('#touchBtns [data-action]');
      if(tap){
        this.taps.add(tap);
        e.preventDefault();
        game.command(tap.dataset.action);
        return;
      }
      const btn=e.target.closest('[data-hold]');
      if(btn){
        btn.setPointerCapture(e.pointerId);
        this.keys.add(btn.dataset.hold);return;
      }
      const pad=e.target.closest('#pad');
      if(pad){
        pad.setPointerCapture(e.pointerId);this.pad=e.pointerId;
        this.setStick(pad,e);return;
      }
      if(e.target!==game.canvas||game.football.active)return;
      if(e.pointerType==='mouse'&&game.data.mouseLook){
        if(e.button===0)this.lock();
        return;
      }
      game.canvas.setPointerCapture(e.pointerId);
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    });
    addEventListener('pointermove',e=>{
      if(game.hud.screen)return;
      if(this.pad===e.pointerId){
        this.setStick(game.hud.el.pad,e);return;
      }
      if(this.drag?.id!==e.pointerId)return;
      const rate=e.pointerType==='touch'?.0067:.00465*game.data.sensitivity;
      game.driver.look((e.clientX-this.drag.x)*rate,(e.clientY-this.drag.y)*rate);
      this.drag.x=e.clientX;this.drag.y=e.clientY;
    });
    const up=e=>{
      if(e.pointerId===this.drag?.id)this.drag=null;
      if(e.pointerId===this.pad)this.centerStick();
      const btn=e.target.closest?.('[data-hold]');
      if(btn)this.keys.delete(btn.dataset.hold);
    };
    addEventListener('pointerup',up);addEventListener('pointercancel',up);
    // Swallow the compatibility click for a touch-HUD action already fired on
    // pointerdown, so toggles such as the camera do not run twice.
    addEventListener('click',e=>{
      const tap=e.target.closest?.('#touchBtns [data-action]');
      if(tap&&this.taps.delete(tap)){e.preventDefault();e.stopPropagation()}
    },true);
    game.canvas.oncontextmenu=e=>e.preventDefault();
    game.canvas.addEventListener('wheel',e=>{
      if(game.hud.screen)return;
      game.driver.zoom=Math.min(1.47,Math.max(.63,game.driver.zoom+e.deltaY*.001));
      e.preventDefault();
    },{passive:false});
  }
  rumble(duration,strong,weak){
    if(this.usingController&&this.game.data.vibration&&!this.game.hud.screen)
      this.controller.rumble(duration,strong,weak);
  }
  controllerHints(active){
    if(active===this.usingController)return;
    if(!active)this.controller.stopRumble();
    this.usingController=active;
    document.body.classList.toggle('controller',active);
    this.game.hud.renderHints();
    this.game.hud.display.touch();
  }
  cursor(){
    this.game.canvas.classList.toggle('freeLook',this.game.data.mouseLook);
  }
  lock(){
    const {canvas,data,hud}=this.game;
    if(document.pointerLockElement||!data.mouseLook||hud.screen)return;
    try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
  }
  unlock(remember=false){
    this.relock=remember&&(document.pointerLockElement===this.game.canvas||this.relock);
    this.locked=false;
    if(document.pointerLockElement===this.game.canvas)document.exitPointerLock();
  }
  restoreCursor(){
    if(this.relock)this.lock();
    this.relock=false;
  }
  setStick(el,e){
    const r=el.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2;
    const d=Math.max(1,Math.hypot(x,z)/(r.width*.33)),dx=x/d,dz=z/d;
    el.firstElementChild.style.transform='translate('+dx+'px,'+dz+'px)';
    this.joy.x=dx/(r.width*.33);this.joy.z=dz/(r.height*.33);
  }
  centerStick(){
    this.joy.x=this.joy.z=0;this.pad=null;
    const n=document.querySelector('#pad div');if(n)n.style.transform='';
  }
  clear(){
    this.keys.clear();this.drag=null;this.centerStick();this.bufferJump=false;
    this.controller.state={};this.controller.stopRumble();
  }
  state(){
    const d=this.game.driver.driving,flight=d&&this.game.driver.car.spec.flight;
    const k=key=>this.keys.has(key)?1:0;
    const dead=v=>Math.abs(v)<.165?0:v;
    let x=dead(this.joy.x),z=dead(this.joy.z);
    const out={
      forward:Math.max(k('KeyW'),d?k('ArrowUp'):0,-z),
      back:Math.max(k('KeyS'),d?k('ArrowDown'):0,z),
      turn:x||k('KeyD')-k('KeyA')||(d?k('ArrowRight')-k('ArrowLeft'):0),
      strafe:flight?k('KeyE')-k('KeyQ'):0,
      descend:k('KeyQ'),
      pan:(d?0:k('ArrowRight')-k('ArrowLeft'))+(flight||this.game.driver.flying?0:k('KeyZ')-k('KeyQ')),
      tilt:d?0:k('ArrowUp')-k('ArrowDown'),
      sprint:k('ShiftLeft')||k('ShiftRight'),
      jump:this.bufferJump,
      brake:k('Space')
    };
    const pad=this.controller.state;
    for(const key of ['forward','back','brake','sprint','descend'])out[key]=Math.max(out[key],pad[key]||0);
    for(const key of ['turn','strafe','pan','tilt'])out[key]||=pad[key]||0;
    this.bufferJump=false;
    return out;
  }
}

