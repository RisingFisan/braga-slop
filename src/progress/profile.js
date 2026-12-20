import {stations} from '../settings/radio.js';
import {changeBalance} from './balance.js';
import {RENDER_SCALES,graphicsDefaults,restoreGraphics} from '../settings/graphics.js';
import {activityLevel} from '../settings/activity.js';
import {WEATHER_ORDER} from '../settings/weather.js';
import {MODELS,PAINTS} from '../vehicles/models.js';
import {DAY_MINUTES} from '../core/daytime.js';

const included=MODELS.flatMap((m,i)=>m.price===0?[i]:[]);
export const SAVE_KEY='braga.openCity.1';

function freshProfile(compact){
  return {
    version:1,started:false,cash:0,cars:[...included],model:0,paint:0,km:0,
    done:{},best:{},visits:[],active:'courier',stage:0,elapsed:0,lapDistance:0,
    venues:[],refreshments:0,energy:0,order:null,hotel:null,stays:0,sets:{},tanks:{},refills:0,
    ...graphicsDefaults(compact),weather:'clear',activity:'standard',clock:946,cycle:true,pins:true,
    language:'en',muted:false,radio:'off',radioVolume:.65,mouseLook:true,sensitivity:1,vibration:true,runSpeed:1
  };
}

function restoreSettings(p,s){
  if(p.language!=='pt')p.language='en';
  if(!stations.some(station=>station.id===p.radio))p.radio='off';
  if(!Number.isFinite(p.radioVolume)||p.radioVolume<0||p.radioVolume>1)p.radioVolume=.65;
  p.mouseLook=p.mouseLook!==false;
  p.vibration=p.vibration!==false;
  p.low=p.low===true;
  p.shadows=s.shadows!==false;
  if(!WEATHER_ORDER.includes(p.weather))p.weather='clear';
  // Older saves used "low" alone to switch lighting effects off.
  p.effects=s.effects===undefined?!p.low:s.effects!==false;
  if(!RENDER_SCALES.includes(p.renderScale))p.renderScale=1;
  restoreGraphics(p,s);
  // Version 1 saves used a boolean traffic switch. Preserve the only state it
  // could express that the density choice cannot: completely empty streets.
  if(s.traffic===false&&s.activity===undefined)p.activity='off';
  p.activity=activityLevel(p.activity);
  delete p.traffic;
  if(!Number.isFinite(p.runSpeed)||p.runSpeed<.5||p.runSpeed>8)p.runSpeed=1;
  if(!Number.isFinite(p.sensitivity)||p.sensitivity<.5||p.sensitivity>1.65)p.sensitivity=1;
}

export function profile(store,compact=false){
  const fresh=freshProfile(compact);
  let s;
  try{s=JSON.parse(store?.getItem(SAVE_KEY)??'null')}catch{return fresh}
  if(s?.version!==1||!Array.isArray(s.visits)||!Array.isArray(s.cars))return fresh;

  // Saves made before the first-launch menu already belong to returning players.
  const p={...fresh,...s,started:s.started!==false};
  restoreSettings(p,s);
  if(!changeBalance(p,s.cash))p.cash=fresh.cash;
  p.cars=[...new Set([...included,...p.cars.filter(i=>Number.isInteger(i)&&MODELS[i])])];
  if(!p.cars.includes(p.model))p.model=0;
  if(!Number.isInteger(p.paint)||!PAINTS[p.paint])p.paint=0;
  if(!Number.isFinite(p.clock)||p.clock<0||p.clock>=DAY_MINUTES)p.clock=fresh.clock;
  if(!Number.isFinite(p.energy)||p.energy<0||p.energy>480)p.energy=0;
  if(!Array.isArray(p.venues))p.venues=[];
  for(const k of ['elapsed','lapDistance','km'])if(!Number.isFinite(p[k])||p[k]<0)p[k]=0;
  for(const k of ['stage','refreshments','stays','refills'])if(!Number.isSafeInteger(p[k])||p[k]<0)p[k]=0;
  for(const k of ['done','best','tanks','sets'])if(!p[k]||Array.isArray(p[k])||typeof p[k]!=='object')p[k]={};
  for(const [id,n] of Object.entries(p.done))if(!Number.isSafeInteger(n)||n<=0)delete p.done[id];
  for(const [id,t] of Object.entries(p.best))if(!Number.isFinite(t)||t<0)delete p.best[id];
  return p;
}

export function save(profile,store){
  try{store?.setItem(SAVE_KEY,JSON.stringify(profile));return !!store}catch{return false}
}
