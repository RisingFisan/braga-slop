import {money} from '../core/math.js';
import {CASH_LIMIT,changeBalance} from '../progress/balance.js';
import {setFlying} from '../game/freeflight.js';
import {icon} from './icons.js';

export {CASH_LIMIT,changeBalance};
export function canFly(g){
  return !g.driver.driving&&!g.driver.ride&&!g.visits.active&&!g.football.active;
}
export function toggleFlight(g){
  const d=g.driver;
  if(!canFly(g)){
    g.say('cheats','Flying mode','Go outside on foot to fly.');
    return;
  }
  setFlying(d,!d.flying||!!d.landing);
  g.input.clear();
  g.hud.refresh();g.follow(true);
  g.save();
  if(!g.hud.screen)g.say('cheats',d.landing?'Landing':'Flying mode',
    !d.landing?(g.input.usingController?'A to climb · B to descend · ↑ to land':g.input.touch?'Hold Up to climb. Tap Land to return.':'Space to climb · Q to descend · Y to land'):'');
}

export function showCheats(h,action){
  const g=h.game,d=g.driver,s=g.data,c=h.el.subPane;
  c.innerHTML='<div class="single scroll cheats"><div class="eyebrow">'+icon('settings',15)+' Settings</div><h2>Cheats</h2>'+
    '<div class="optionsGrid"><section><h3>Movement</h3>'+
    '<label class="setting" for="runSpeed"><span>Running speed</span><output id="runFactor" for="runSpeed"></output></label>'+
    '<input aria-label="Running speed" id="runSpeed" type="range" min="0.5" max="8" step="0.25" value="'+s.runSpeed+'">'+
    '<div class="scale"><span>0.5×</span><span>8×</span></div>'+
    '<p>Hold Shift or Run to use this speed outdoors. Indoor running speed stays the same.</p>'+
    '<button id="personalFly" class="setting" '+(canFly(g)?'':'disabled')+'><span>Flying mode</span><b></b></button>'+
    '<p>'+(canFly(g)?'Y toggles flight. Move with WASD, climb with Space, descend with Q and boost with Shift. Land to interact.':'Go outside on foot to fly.')+'</p>'+
    '<button class="action" id="clearMovement">'+icon('restart',16)+'Reset movement</button></section>'+
    '<section><h3>Money</h3><div class="setting"><span>Current balance</span><output id="moneyNow" aria-live="polite"></output></div>'+
    '<form id="funds"><label for="cashAmount">New balance in euros</label><div class="inputBar"><input id="cashAmount" inputmode="numeric" type="number" step="1" min="0" max="'+CASH_LIMIT+'" required>'+
    '<button class="action strong" type="submit">Set money</button></div></form>'+
    '<div class="cashKeys">'+[-1000,1000,10000].map(n=>'<button class="action" data-funds="'+n+'">'+(n<0?'−':'+')+money(Math.abs(n))+'</button>').join('')+'</div>'+
    '<p>The buttons change your balance immediately. Purchases and job progress stay unchanged.</p></section></div>'+
    '<div class="actions">'+action('backOptions','Back to settings','settings')+action('resume','Back to Braga','play',true)+'</div></div>';
  h.lang.apply(c);
  const el=id=>c.querySelector('#'+id),range=el('runSpeed'),fly=el('personalFly'),input=el('cashAmount');
  const speed=()=>{
    s.runSpeed=d.runSpeed=range.valueAsNumber;
    el('runFactor').textContent=s.runSpeed.toLocaleString(h.lang.pt?'pt-PT':'en-GB')+'×';
    range.setAttribute('aria-valuetext',el('runFactor').textContent);
  };
  const state=()=>{
    fly.setAttribute('aria-pressed',String(d.flying));
    const b=fly.querySelector('b');
    b.className=d.flying?'on':'off';b.textContent=h.lang.text(d.flying?'On':'Off');
  };
  const balance=()=>{
    input.value=String(s.cash);
    el('moneyNow').textContent=h.el.footer.querySelector('.wallet').textContent=money(s.cash);
  };
  const change=amount=>{
    if(!changeBalance(s,amount))return;
    balance();g.save();g.audio.cue('click');
  };
  range.oninput=speed;
  range.onchange=()=>{speed();g.save()};
  fly.onclick=()=>{toggleFlight(g);state()};
  el('clearMovement').onclick=()=>{
    range.value='1';speed();
    if(d.flying&&!d.landing)toggleFlight(g);
    state();g.save();
  };
  el('funds').onsubmit=e=>{e.preventDefault();change(input.valueAsNumber)};
  for(let button of c.querySelectorAll('[data-funds]'))button.onclick=()=>change(s.cash+Number(button.dataset.funds));
  speed();state();balance();
}

