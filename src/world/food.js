import {floorNo,counters as novaStops,gym as novaGym} from './sites/nova.js';
import {distance} from '../core/math.js';
import {district} from './places.js';
import {xy,A} from './sites/minhocenter.js';
import {parqueStop,UPPER,point as parquePoint,A as parqueAngle} from './sites/bragaParque.js';
import {counters} from './sites/minhoRetail.js';

export const grocery=k=>['supermarket','greengrocer','convenience'].includes(k);
export const pastry=k=>['bakery','pastry','ice_cream','confectionery'].includes(k);
export const cafe=k=>k==='cafe'||pastry(k);

const labels={
  restaurant:'Restaurant', cafe:'Café', fast_food:'Fast food', supermarket:'Supermarket',
  greengrocer:'Greengrocer', convenience:'Convenience store', ice_cream:'Ice cream',
  confectionery:'Confectionery', bakery:'Bakery', pastry:'Pastry shop'
};
const names={
  restaurant:'restaurant restaurants restaurante restaurantes comer food comida',
  fast_food:'restaurant restaurants restaurante restaurantes fast food comida rápida takeaway comer',
  cafe:'cafe cafes esplanada coffee coffeehouse pastelaria',
  bakery:'padaria padarias pao bakeries cafes cafes bread',
  pastry:'pastelaria pastelarias cakes cafés cafe pastry shop',
  ice_cream:'gelataria sorveteria gelados gelato icecream cafe',
  confectionery:'doces doçaria chocolataria sweets chocolates cafe',
  supermarket:'supermarket supermarkets markets supermercado supermercados hipermercado groceries mercearia',
  convenience:'supermarket supermercado groceries shops grocery market mercearia minimercado',
  greengrocer:'fruit fruitaria frutaria fruit shop groceries mercearia legumes'
};
const index=new WeakMap();

// Keep business trips separate from the civic discovery awards. Each stop
// retains its surveyed door or a shared public entrance for tenants.
export function foodIndex(w,places){
  if(index.has(w))return index.get(w);
  const byId=new Map(),hubs=new Map(),doors=new Map();
  const addresses=new Map(places.map(p=>[p.id,p]));
  const stops=(w.businesses||[]).map(s=>{
    // The centre's current plan lists Ali Baba at the former soup counter.
    // Retain the mapped ID so saved visits and delivery jobs still resolve.
    if(s.hub==='bragaparque'&&s.unit==='LJ 303A')s={...s,name:'Ali Baba Kebab Haus',cuisine:'kebab'};
    const mall=addresses.get(s.hub)?.name;
    const branch=s.branch&&s.branch!=='Braga'?s.branch:'';
    const area=district(s.x,s.z,w);
    const group=grocery(s.kind)?'groceries':cafe(s.kind)?'cafes':'food';
    const line=mall||branch||s.street;
    const location=[...new Set([line,s.street,area].filter(Boolean))].join(' · ');
    const category=labels[s.kind]||'Restaurant';
    const p={...s,id:'food-'+s.id,source:s.id,business:true,category,group,info:location,line,
      pitch:s.hub?.044:.083,keywords:[s.name,s.brand,s.street,mall,branch,area,s.cuisine,category,names[s.kind]].join(' ')};
    // Keep the shared street address in the source directory. In the
    // continuous mall each searchable destination is its own counter.
    const counter=s.hub==='minho'&&w.minho&&counters.find(q=>q.id===s.id);
    if(counter){
      const {u,v,a}=counter;
      const [tx,tz]=xy(u,v),[x,z]=xy(u-1.77*Math.sin(a),v+1.77*Math.cos(a));
      Object.assign(p,{tx,tz,x,z,a:A+a,inWorld:true});
      if(counter.checkouts)p.checkouts=counter.checkouts.map(u=>xy(u,v));
      if(counter.kiosks)p.kiosks=counter.kiosks.map(q=>xy(q.u,q.v));
    }
    if(s.hub==='bragaparque'&&w.parque){
      Object.assign(p,parqueStop(s.id));
      p.info+=' · Piso '+(p.level===UPPER?2:1);
    }
    if(s.hub==='nova'&&w.nova){
      Object.assign(p,novaStops.get(s.id));
      p.info+=' · Piso '+floorNo(p.level);
    }
    byId.set(p.id,p);
    if(s.hub){
      if(!hubs.has(s.hub))hubs.set(s.hub,[]);
      hubs.get(s.hub).push(p);
    }
    const key=p.x+','+p.z;
    if(!doors.has(key))doors.set(key,[]);
    p.door=key;
    doors.get(key).push(p);
    return p;
  });
  const result={stops,byId,hubs,doors};
  index.set(w,result);
  return result;
}

// Other tills and touchscreens belong to the same shop and save record.
// Only the customer-facing side accepts an interaction.
function atTerminal(points,p,a,r){
  return points?.some(([x,z])=>{
    const dx=p.x-x,dz=p.z-z;
    return dx*dx+dz*dz<r*r&&dz*Math.cos(a)-dx*Math.sin(a)>.12;
  });
}
export const atOrderScreen=(stop,p)=>!!atTerminal(stop?.kiosks,p,stop?.a,1.56);

export function approach(w,food,driver,preferred){
  if(driver.driving||driver.ride||driver.support||driver.swimming||driver.jump>.42)return null;
  const p=driver.p;
  if(p.level!=null&&w.infra.pick(p.x,p.z,p.level,.2)?.route.tunnel)return null;
  let best=Infinity,at=null;
  for(const stop of food.stops){
    if(stop.kind==='fuel'||(stop.inWorld||stop.level!=null)&&(p.level??null)!==(stop.level??null))continue;
    if(stop.inWorld){
      if(atOrderScreen(stop,p)||atTerminal(stop.checkouts,p,stop.a,2.38))return stop;
      if((p.z-stop.tz)*Math.cos(stop.a)-(p.x-stop.tx)*Math.sin(stop.a)<.12)continue;
    }
    if(Math.abs(stop.x-p.x)>5.5||Math.abs(stop.z-p.z)>5.5)continue;
    const d=distance(stop,p);
    if(d>(stop.inWorld?2:stop.hub?5.4:3.74)||Math.abs(w.floor(stop.x,stop.z,stop.level)-p.y)>1.64)continue;
    // Do not open a shop through a wall from the opposite pavement.
    if(!stop.hub&&(p.x-stop.tx)*-Math.sin(stop.a)+(p.z-stop.tz)*Math.cos(stop.a)<.12)continue;
    const back=Math.atan2(stop.tx-p.x,p.z-stop.tz);
    const rank=d-.875*Math.cos(driver.yaw-back)-(stop.id===preferred?2.45:0);
    if(rank>=best)continue;
    if(d>.88&&[.23,.5,.75].some(f=>w.blocked(p.x+(stop.x-p.x)*f,p.z+(stop.z-p.z)*f,.17,0,true,p.level)))continue;
    best=rank;at=stop;
  }
  return at;
}

const serviceWords={
  fuel:'fuel refill petrol filling fuel station gas stations pumps electric charge gasoline postos de abastecimento bombas gasolina gasóleo combustível carregamento',
  gym:'gym gyms fitness workout weights exercise health club treadmill rowing ginásios musculação treino desporto',
  hotel:'hotel hotels motel stay room reception lodging accommodation bed sleep hotéis quartos dormir receção alojamento'
};
const namesForService={fuel:'Fuel station',gym:'Gym',hotel:'Hotel'};
const mixed=new WeakMap();

// The OSM objects behind two filling stations also carry a shop. Keep
// separate discovery keys for the pump and its public shop door.
export function cityDirectory(w,places){
  let all=mixed.get(w);
  if(all)return all;
  const food=foodIndex(w,places);
  const byId=new Map(food.byId),hubs=new Map(),doors=new Map();
  for(const [k,v] of food.hubs)hubs.set(k,[...v]);
  for(const [k,v] of food.doors)doors.set(k,[...v]);
  const services=(w.services||[]).map(s=>{
    const hub=places.find(p=>p.id===s.hub),area=district(s.x,s.z,w);
    const category=s.type==='motel'?'Motel':namesForService[s.kind];
    const id='service-'+s.id;
    const address=s.street+(s.number?', '+s.number:'');
    const line=hub?.name||s.branch||address;
    const info=[...new Set([line,address,area].filter(Boolean))].join(' · ');
    const door=hub?hub.x+','+hub.z:s.x+','+s.z;
    const p={...s,id,source:id,osmId:s.id,service:true,business:true,door,info,line,category,
      group:s.kind,pitch:s.kind==='fuel'?-.046:s.hub?.044:.083,
      keywords:[s.name,s.brand,s.street,s.branch,s.number,s.postcode,s.aliases,s.sport,
        hub?.name,area,category,serviceWords[s.kind]].join(' ')};
    if(hub){
      if(!hubs.has(s.hub))hubs.set(s.hub,[]);
      const tenants=hubs.get(s.hub);
      if(w.nova&&s.hub==='nova'){
        Object.assign(p,novaGym,{walkInGym:true});
        p.info+=' · Piso '+floorNo(p.level);
        p.door=p.x+','+p.z;
      }else if(w.parque&&s.hub==='bragaparque'){
        const {x:tx,z:tz}=parquePoint(17.6,-145.6);
        Object.assign(p,parquePoint(17.6,-143.6,UPPER),{tx,tz,a:parqueAngle});
        p.door=p.x+','+p.z;
      }else if(tenants.length)p.door=tenants[0].door;
      tenants.push(p);
    }
    byId.set(id,p);
    if(!doors.has(p.door))doors.set(p.door,[]);
    doors.get(p.door).push(p);
    return p;
  });
  const fuel=services.filter(s=>s.kind==='fuel');
  const stops=food.stops.concat(services);
  all={byId,hubs,doors,services,stops,fuel};
  mixed.set(w,all);
  return all;
}
