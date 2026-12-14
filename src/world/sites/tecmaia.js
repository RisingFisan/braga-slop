import {frame,heading,rect,TAU} from '../../core/math.js';
import {shuttle} from './shuttle.js';
import {criticalAngle,criticalFrame,criticalBlocks,stairFoot,yardWalk} from './critical.js';

// Campus coordinates are in metres from the pine on Rotunda Cidade da Maia.
// The entire site has its own street graph. A distinct origin also keeps
// Braga's coordinate-based activities and old saves out of the campus.
export const origin=8000,angle=-.30,xy=frame(origin,0,angle);
export function transform(ring){
  const p=[];
  for(let i=0;i<ring.length;i+=2)p.push(...xy(ring[i],ring[i+1]));
  return p;
}
export const perimeter=[
  -172,-113,231,-113,246,-105,258,-88,265,-61,263,-42,252,-19,251,11,
  220,12,196,17,185,24,176,28,173,39,181,48,199,47,270,77,280,86,
  285,116,282,149,8,154,7,103,-13,86,-150,83,-161,75,-173,36,-168,-34,-162,-65
];
export const inbound=shuttle(xy(28,137),angle+Math.PI/2,'Minho Center');
export const entranceWall={x:24.6,z:151.3,width:13.9,depth:.58,height:3.18};
export const matchpointBalls=[[-17.2,-78.44,1.14],[-17.2,-81.58,.74]];
export const matchpointFlags=Array.from({length:8},(_,i)=>[-13.53,-76.55-i*3.18]);
export const woods=[
  [171,-108,223,-108,242,-101,256,-76,255,-48,244,-11,247,6,197,11,190,-12,193,-65,170,-72],
  [-88,-46,-26,-49,-26,-38,-61,-29,-87,-17],
  [-94,-6,-82,-6,-52,-18,-39,-18,-40,14,-79,14,-95,6]
];
export const spine='Avenida do Parque',north='Rua da Ciência',east='Rua do Saber',south='Rua do Conhecimento';
// Place the map text on straight runs, rather than across the inside of a bend.
export const streetLabels={
  [spine]:[11,64,11,138],[north]:[13,-60,150,-60],
  [east]:[54,1.3,96,18.3],[south]:[18,132,93,132]
};
export const buildingLabels={
  adidas:['Adidas'],critical:['Critical','Manufacturing'],tecnologias:['Tecnologias'],
  evolutis:['Evolutis'],nonius:['Infineon · Nonius'],business:['Business Center'],
  genesis:['Génesis'],infineon:['Infineon']
};
const circle=Array.from({length:16},(_,i)=>[11*Math.cos(i*TAU/16),11*Math.sin(i*TAU/16)]).flat();
const atSteps=criticalFrame(14.4,26.8),atTurn=criticalFrame(41.47,26.8);
// Shared axes for road surfaces, traffic, garage placement and directions.
// Pedestrian paths are kind 8. They connect at the same vertices as the roads.
export const lanes=[
  [spine,7.4,[11,140,11,132,11,103,11,94,11,80,11,55,11,36,11,14,10.16,4.21]],
  [spine,6.8,[-10.16,4.21,-11,19,-11,30,-11,55,-11,70,-7,77,11,94]],
  ['',6.4,[...circle,11,0]],
  [spine,7.4,[-4.21,-10.16,-5,-19,-5,-32,-5,-38,-5,-60,-5,-106]],
  [north,6.5,[-116,-60,-103,-60,-91,-60,-55,-60,-18,-60,-5,-60,13,-60,42,-60,61,-60,90,-60,126,-60,150,-60,157,-57,160,-52,160,-44,157,-40,150,-38,90,-38,61,-38,13,-38,-5,-38]],
  [east,6.6,[11,0,32,0,49,0,61,3,93,16.1,103,20,...criticalFrame(14.4,31),...criticalFrame(-24,31),175,52.5]],
  [south,6.4,[11,132,18,132,55,132,93,132,102,128,112,115,126,115,149,115,156,108,165,87,175,64,175,52.5]],
  ['',6,[61,3,61,-19,61,-31,61,-38,61,-60],5],
  ['',6,[13,-38,13,-31,13,-19,61,-19,90,-19,126,-19,131,-23,131,-28,126,-31,90,-31,61,-31,13,-31],5],
  ['',5.5,[175,52.5,184,54,202,56,237,71.1,269,84.9,277,92,279,103,263,136,255,140,243,140,208,125,179,113,156,108],5],
  ['',3.2,[-103,-60,-95,-45,-95,-25,-103,-10,-103,19,-103,51,-118,51],8],
  ['',3.2,[-149,-10,-135,-10,-103,-10,-87,-10,-58,-22,-35,-32,-19,-32,-5,-32],8],
  ['',3,[-135,-10,-135,14,-135,20],8],
  ['',3.1,[-19,-32,-19,-5,-19,19,-11,19],8],
  ['',3.5,[-19,19,-19,30,-11,30],8],
  ['',3.5,[-19,30,-19,46,-43,46,-64,46],8],
  ['',3,[-11,55,11,55,20,55,36,55,64,55,79,55,79,84,79,92],8],
  ['',3,[11,36,20,47,20,55],8],
  ['',3,[-55,-60,-55,-72],8],
  ['',3,[42,-60,42,-72],8],
  ['',3,[126,-60,126,-72],8],
  ['',3,[103,20,...atTurn,99,31,96,39,96,55],8],
  ['',2.08,yardWalk,8],
  ['',2.5,[...criticalFrame(14.4,40),...criticalFrame(14.4,31),...atSteps,...stairFoot],8],
  // Route walkers along the pavement to the turn for the covered passage.
  ['',1.72,[...atSteps,...atTurn],8],
  ['',3,[202,56,197,78,195,84],8]
];

// A local +Z façade always faces the approach.
export const blocks=[
  // id, centre, span, depth, height, rotation
  ['adidas',-55,-87,68,26,15.7,0],
  ['evolutis',-122,-88,31,25,17.1,0],
  ['tecnologias',42,-87,68,26,15.9,0],
  ['nonius',126,-87,68,26,16.3,0],
  ['business',-79,47,52,20,13.3,-Math.PI/2],
  ['conference',-48,29,42,16,10.2,0],
  ['auditorium',-43,64,52,18,14.4,0],
  ['genesis',56,41,62,23,8.35,Math.PI],
  ['labs',49,77,54,24,8.1,0],
  ['workshops',59,107.5,72,23,8.6,0],
  ['link',86.75,67.5,10.5,29,9.8,0],
  ['labReturn',95,77.5,6,9,9.8,0],
  ['rearWing',104.4,99.55,19,8.9,5.41,0],
  ['infineon',238,101,58,43,10.3,criticalAngle],
  ['annex',194,97,22,20,8.6,.408],
  ['porter',11.7,147,5.6,5.3,3.54,0]
].map(([id,x,z,width,depth,height,a])=>({id,x,z,width,depth,height,a,ring:rect(x,z,width,depth,a)}))
  .concat(criticalBlocks);

export const courts=[[-127,-25,38,19],[-135,46,16,31],[-115,46,16,31]];
export const parking=[
  // first bay, count, angle along the row
  [-88,-54,10,0],[-47,-54,11,0],[17,-54,14,0],[70,-54,19,0],[130,-54,9,0],
  [17,-44,13,0],[70,-44,20,0],[130,-44,9,0],[18,-25,14,0],[68,-25,20,0],
  [-5,21,11,Math.PI/2],[5,21,11,Math.PI/2],
  [71,13,10,.408],[...criticalFrame(37,37.3),7,.408],[...criticalFrame(5.8,37.3),12,.408],
  [...criticalFrame(-20.45,-35.57),4,.408],
  [40,138,18,0],[27,126,22,0],[180,120,23,.408]
];
export const stride=2.74;
export const terraces=[[-60,41],[-54,41],[-60,50],[-54,50],
  ...[[11,-18],[15,-18],[11,-22],[15,-22]].map(p=>criticalFrame(...p))];

// Foreground planting and furniture along the main walks.
export const furniture=[];
function row(kind,x,z,dx,dz,n,a=0,scale=1){
  for(let i=0;i<n;i++)furniture.push([kind,x+i*dx,z+i*dz,a,scale]);
}
row('tree',-1.6,17,0,10,6,0,.92);
row('tree',1.6,18,0,10,6,0,.85);
row('tree',17,12,0,9,4,0,.86);
row('tree',17,62,0,11,5,0,.86);
row('tree',-16,40,0,9,4,0,.92);
row('tree',-14,-12,0,-13,4);
row('tree',-102,-49,11,0,4);
row('tree',-29,-49,10,0,2);
row('tree',-92,-68,12,0,3,0,.77);
row('tree',-42,-68,12,0,3,0,.77);
row('tree',8,-68,12,0,13,0,.72);
row('tree',21,-49,13,0,1,0,.74);
row('tree',47,-49,13,0,1,0,.74);
row('tree',73,-49,13,0,6,0,.74);
row('tree',-148,-48,0,11,5);
row('tree',-143,8,11,0,4,0,.85);
row('tree',-150,72,11,0,6);
row('tree',-96,-3,11,0,5,0,1.13);
row('tree',-86,13,12,0,5);
row('tree',-32,-12,0,10,3);
row('tree',-149,-105,13,0,11);
row('tree',17,-106,12,0,15);
row('tree',169,-94,0,12,8);
row('tree',184,-95,13,0,4);
row('tree',206,-49,0,13,5);
row('tree',228,-79,0,12,7);
row('tree',42,17,11,0,3,0,.84);
row('tree',101,88,0,9,1,0,.79);
row('tree',69,92,-10,0,5,0,.68);
row('tree',39,148,13,0,18);
row('tree',-158,-10,0,10,8);
row('tree',-98,12,0,10,7);
row('tree',26,9,11,0,4);
row('tree',31,121,11,0,6,0,.72);
row('tree',123,8,8,3.5,7,0,.86);
for(const [x,z,k] of [[32,19,.78],[23,-27,.87],[-22,42,.86],[-8,42,.78],[23,42,.76]]){
  furniture.push(['tree',...criticalFrame(x,z),0,k]);
}
for(const [x,z,k] of [[20.9,23.1,1.15],[-31.4,24,1.04],[33.5,23,.91],[24.8,-29.4,.96]]){
  furniture.push(['pine',...criticalFrame(x,z),0,k]);
}
row('tree',207,53,10,4.32,7,0,.82);
row('lamp',16,22,0,29,4,Math.PI/2);
row('lamp',-16,8,0,25,3,-Math.PI/2);
row('lamp',-12,-19,0,-25,4,-Math.PI/2);
row('lamp',-100,-65,30,0,9);
row('lamp',24,-34.5,30,0,4,Math.PI);
row('lamp',72,2,23,10,2,.408);
for(const x of [30,8.4,-14.5,-29.4])furniture.push(['lamp',...criticalFrame(x,40.91),.408,1]);
row('lamp',36,144,31,0,3,Math.PI);
row('bench',-23,-13,0,12,3,Math.PI/2);
row('bench',-78,-47,13,0,4);
row('bench',-71,-20,11,-4.5,3,-.395);
row('bench',-43,39,0,12,2,Math.PI/2);
row('bench',25,24,11,0,3,Math.PI);
furniture.push(['bench',...criticalFrame(10.21,-25.88),criticalAngle,1]);
furniture.push(['bin',...criticalFrame(7.84,-25.85),criticalAngle,1]);
row('bin',-21,8,0,-24,2);
row('charger',68,143,12,0,2,Math.PI);

export const campusPlaces=[
  ['tecmaia','TecMaia · Portaria','Transport',11.5,124,11.7,147,.04,'The park entrance on Rua Engenheiro Frederico Ulrich. The shuttle beside the gate goes back to Minho Center.'],
  ['critical','Critical Manufacturing','Business',...criticalFrame(14.4,37.9),...criticalFrame(10.6,20.2),.094,'Take the steps beside the motorcycle bay on Rua do Saber. The blue square marks reception between two wings of Génesis.'],
  ['patio','Pátio do Génesis · Mon Bistrot','Garden',...criticalFrame(17.6,-21),...criticalFrame(10,-16.3),.116,'Follow the path beside Critical Manufacturing under the covered link to find four white parasols in the inner garden.'],
  ['adidas','Adidas · Matchpoint','Business',-55,-44,-55,-75,.153,'Four tiers of blue glass overlook Rua da Ciência. Look for the giant lettering across the upper windows.'],
  ['rotunda','Rotunda Cidade da Maia','Garden',-5,16,0,0,.138,'An umbrella pine marks the junction of Avenida do Parque and Rua do Saber.'],
  ['business','TecMaia Business Center','Business',-19,44,-59,45,.11,'Flagpoles mark the opening into the white courtyard, with the auditorium on the south side.'],
  ['genesis','Edifício Génesis','Business',29,15,43,30,.069,'Low connected wings, planted walks and courtyards recall the park’s industrial origins.'],
  ['courts','Ténis e Padel','Sport',-128,19,-130,46,.008,'The courts sit west of the Business Center, across the gardens from the football pitch.'],
  ['evolutis','Edifício Evolutis','Business',-110,-54,-122,-76,.19,'Bands of coloured sunshades wrap the corner at the west end of Rua da Ciência.'],
  ['tecnologias','Edifício Tecnologias · Synopsys','Business',34,-48,42,-75,.16,'Long white bands shade the ribbon windows facing the central car park.'],
  ['nonius','Infineon · Nonius','Business',119,-48,126,-75,.14,'Blue windows and projecting concrete ledges mark the east end of the row of offices.'],
  ['infineon','Edifício Infineon','Business',218,62,247,81,.104,'A silver-clad building beside the eastern bend of Rua do Conhecimento.']
].map(([id,name,category,u,v,s,t,pitch,info])=>{
  const [x,z]=xy(u,v),[tx,tz]=xy(s,t);
  return {id,name,category,x,z,tx,tz,a:heading(tx-x,tz-z),pitch,info,region:'tecmaia'};
});
