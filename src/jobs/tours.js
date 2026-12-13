import {AIRFIELD,HELIPAD} from '../vehicles/flight.js';
import {heading,distance} from '../core/math.js';

// Flying over a site uses the landmark itself, not the walking entrance. All
// elevations, including the helicopter's, are in the terrain's vertical datum.
export function flightTour(w,places){
  const stops=[
    ['nova',38,'Fly over Nova Arcada'],
    ['stadium',80,'Fly over A Pedreira'],
    ['republica',124,'Fly over Praça da República'],
    ['park',129,'Fly over Parque da Ponte'],
    ['campus',163,'Fly over the university']
  ];
  const gates=stops.map(([id,y,goal])=>{
    const place=places[id];
    const x=place.tx,z=place.tz;
    const point={...place,x,y,z,flight:true};
    return {place,point,name:place.name,kind:'fly',goal,action:'',auto:true,radius:69};
  });
  const a=heading(gates[0].point.x-AIRFIELD.x,gates[0].point.z-AIRFIELD.z);
  const base={place:places.air,point:places.air,name:places.air.name,
    kind:'base',goal:'Board the helicopter at the airfield',action:'Start flight',radius:16,
    launch:{...AIRFIELD,a,model:8}};
  const landing={...places.hospital,...HELIPAD,y:w.hospitalDeck+.285,flight:true,pad:true};
  const pad={place:places.hospital,point:landing,name:'Heliporto · Hospital de Braga',
    kind:'land',goal:'Land on the hospital helipad',action:'',auto:true,radius:14};
  return {id:'sky',name:'Braga from the air',type:'Flight',icon:'helicopter',pay:460,
    intro:'Take off from Palmeira, fly through five gold rings and land on the hospital pad. The arrows beside each ring show how far to climb or descend.',
    finish:'Touchdown at Hospital de Braga.',steps:[base,...gates,pad]};
}

export function throughRing(p,step){
  return !!(p.spec?.flight&&p.airborne&&Math.hypot(distance(p,step.point),p.y-step.point.y)<step.radius);
}

// A missed approach should not require restarting a multi-kilometre trip.
// Return to the last cleared gate, already facing the current one.
export function restartPoint(job,index,model){
  const prev=job.steps[index-1],current=job.steps[index];
  if(!prev||!current)return null;
  if(job.id==='este'){
    const {x,z,a,level}=prev.launch||prev.point;
    return {x,z,a,level,model:model===7?7:6};
  }
  if(prev.launch)return prev.launch;
  const {x,y,z}=prev.point;
  const a=heading(current.point.x-x,current.point.z-z);
  return {x,z,a,altitude:y,model:8};
}


// The Este trail switches banks twice and passes under Avenida da
// Liberdade. The two checkpoints on structures must use the riding deck.
export function riverRide(w,places){
  const first=places.ecovia;
  const launch={x:first.x,z:first.z,a:-3.122,model:6};
  const start={place:first,point:first,name:first.name,kind:'pedal',launch,
    goal:'Start by the footbridge',action:'Start ride',radius:8.3};
  const gates=[
    [693.7,717.3,-1.923,'Rua dos Barbosas'],
    [561.3,762,-1.936,'Avenida da Liberdade',281],
    [436.3,810.5,-1.875,'Parque da Ponte'],
    [289.9,842.8,-1.946,'Forum Braga'],
    [112.1,961.3,-1.59,'Rio Este'],
    [-18.3,945.9,.326,'Santa Justa',289],
    [-189.6,925.1,-1.434,'Rua Padre Armando Lira'],
    [-328.7,987.1,-2.62,'Ecovia do Rio Este'],
    [-345.5,1115.1,-3.062,'Rua Nova do Couteiro'],
    [-405.1,1227.8,-2.538,'Rio Este']
  ].map(([x,z,a,name,level],i)=>{
    const point={...first,x,z,a,tx:x,tz:z,name,id:'este-'+i,level};
    const goal=i===1?'Ride through the underpass':i===5?'Cross the river':
      i===9?'Reach the finish':'Follow the riverside path';
    return {place:point,point,name,kind:'cycleGate',goal,action:'',auto:true,radius:level==null?6.63:4.84};
  });
  return {id:'este',name:'Along the Este',type:'Cycle trail',icon:'bicycle',pay:270,par:315,
    intro:'Ride a loan bicycle along the riverside path. To ride a scooter instead, choose one in the garage before starting. Cross both bridges and use the underpass.',
    finish:'You followed the Este all the way to the finish.',steps:[start,...gates]};
}

