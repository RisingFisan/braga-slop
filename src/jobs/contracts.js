import {busRoutes,transitJob} from './transit.js';
import {flightTour,riverRide} from './tours.js';
import {foodIndex} from '../world/food.js';
import {penaltyField,fieldXY} from '../world/sites/pitches.js';
import {raceway} from './circuit.js';
import {marketXY} from '../world/sites/market.js';
import {distance} from '../core/math.js';
import {findParking} from '../vehicles/placement.js';
import {MODELS} from '../vehicles/models.js';

export function delivery(from,to){
  return {
    id:'takeaway',name:'Made to order',type:'Courier',icon:'bag',pay:Math.max(58,Math.min(295,48+Math.round(distance(from,to)*.069))),
    intro:'Go inside and collect the order at the counter. Deliver it on foot. Other restaurants, cafés and shops have their own orders.',
    finish:'The customer has their order.',
    steps:[
      {place:from,point:from,name:from.name,kind:'counter',goal:'Collect the order inside',
        action:from.inWorld?'Collect order':'Go inside',radius:from.inWorld?2:4.03},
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
    ...(w.transit?busRoutes(w).map(transitJob):[]),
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
