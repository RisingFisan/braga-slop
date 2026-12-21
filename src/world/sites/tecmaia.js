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
const eastBoundary=[
  231,-113,246,-105,258,-88,265,-61,263,-42,252,-19,251,11,
  220,12,196,17,185,24,176,28,173,39,181,48,199,43,270,73,280,86,
  285,116,282,149
];
const westBoundary=[5.6,154,5.6,103,-13,86,-150,83,-161,75,-173,36,-168,-34,-162,-65];
export const perimeter=[-172,-113,...eastBoundary,...westBoundary];
export const shuttleBay=[28,138.3];
export const inbound=shuttle(xy(...shuttleBay),angle+Math.PI/2,'Minho Center');
export const entranceWall={x:24.6,z:151.3,width:13.9,depth:.58,height:3.18};
// Leave the two controlled entrances free of railings. The play area
// still ends at the closed arms and the north gate.
const wallEnd=entranceWall.x+entranceWall.width/2;
const fenceEnd=154-(wallEnd-5.6)*5/(282-5.6);
export const fenceRuns=[
  [...westBoundary,-172,-113,-10.56,-113],
  [.56,-113,...eastBoundary,wallEnd,fenceEnd,wallEnd,entranceWall.z]
];
export const conferenceGallery={x:-48,z:35.8,width:37.84,depth:2.4,soffit:3.46};
// The stair and the window over it share a deep reveal facing the avenue.
export const conferenceDoor={x:-27,z:29,width:4.32,depth:2.04,soffit:4.78};
export const conferenceCrossing=[-16.4,52.95];
export const hydrants=[[-19.42,24.38],[5.76,-65.24]];
export const matchpointBalls=[[-17.2,-78.44,1.14],[-17.2,-81.58,.74]];
export const matchpointFlags=Array.from({length:8},(_,i)=>[-14.28,-76.55-i*3.18]);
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
// Z increases southwards. Follow the ring anticlockwise and use the exact
// same vertices for its approaches (the graph keys round to decimetres).
const circle=Array.from({length:16},(_,i)=>[11*Math.cos(i*TAU/16),-11*Math.sin(i*TAU/16)]);
const atSteps=criticalFrame(14.4,27.75),atTurn=criticalFrame(41.47,26.8);
// The signed, recessed frontage faces the parking court to the south.
// Lay out the adjoining wings, walks and bays in that same frame.
export const infineonAngle=.408,infineonFrame=frame(236,93,infineonAngle);
export const infineonArrow=[...infineonFrame(-33.7,27.28),infineonAngle+Math.PI/2];
// Shared axes for road surfaces, traffic, garage placement and directions.
// The optional fifth field counts lanes in the sole direction of travel.
// Pedestrian paths are kind 8. They connect at the same vertices as the roads.
export const lanes=[
  [spine,7.4,[11,94,11,80,11,55,11,36,11,14,...circle[15]],4,2],
  [spine,6.8,[...circle[9],-11,19,-11,30,-11,55,-11,70,-7,77,11,94],4,2],
  ['',6.4,[...circle.flat(),11,0],4,2],
  [spine,7.4,[11,140,11,132,11,103,11,94]],
  [spine,6,[...circle[4],-.5,-19,-.5,-32,-.5,-38,-.5,-60,-.5,-99,-1.8,-104,-5,-106],4,2],
  [north,6.5,[-116,-60,-103,-60,-91,-60,-55,-60,-18,-60,-9.5,-60,-.5,-60]],
  [east,6.6,[11,0,32,0,52,.75,61,3,93,16.1,103,20,...criticalFrame(14.4,31),...criticalFrame(-24,31),175,52.5]],
  [south,6.4,[11,132,18,132,55,132,93,132,102,128,112,115,126,115,149,115,156,108,165,87,175,64,175,52.5]],
  // Both service courts have a single road entrance. The north row of
  // bays separates the first from the Rua da Ciência office loop.
  ['',6,[52,.75,52,-19],5],
  ['',6,[16,-19,52,-19,126,-19],5],
  ['',6.4,[156,108,...infineonFrame(-54,35),...infineonFrame(-46,32.5),...infineonFrame(-37,32.5),
    ...infineonFrame(8,32.5),...infineonFrame(29,32.5),...infineonFrame(34,30),...infineonFrame(36,25),...infineonFrame(36,-13)],5],
  ['',3.2,[-103,-60,-95,-45,-95,-25,-103,-10,-103,19,-103,51,-107,51],8],
  ['',3.2,[-149,-10,-135,-10,-103,-10,-87,-10,-58,-22,-35,-32,-19,-32,-9.5,-32,-.5,-32],8],
  ['',3,[-135,-10,-135,14,-135,20,-135,30.5],8],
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
  ['',1.72,[...atSteps,...criticalFrame(19,26.8),...atTurn],8],
  ['',2.6,[...infineonFrame(-37,32.5),...infineonFrame(-37,22.4)],8],
  // The planted divider opens at the two junctions and north gate.
  [spine,6,[-5,-106,-8.2,-104,-9.5,-99,-9.5,-60,-9.5,-38,-9.5,-32,-9.5,-19,...circle[6]],4,2],
  [north,6.5,[-.5,-38,13,-38,42,-38,61,-38,90,-38,126,-38,150,-38,157,-40,160,-44,160,-52,157,-57,150,-60,126,-60,90,-60,61,-60,42,-60,13,-60,-.5,-60],4,2],
  // Connect the two north parking walks to the office crossings.
  ['',2.6,[42,-38,42,-60],8],
  ['',2.6,[126,-38,126,-60],8],
  ['',2.6,[90,-38,90,-60],8],
  ['',3,[...infineonFrame(8,32.5),...infineonFrame(8,18.9)],8]
];

// A local +Z façade always faces the approach.
export const blocks=[
  // id, centre, span, depth, height, rotation
  ['adidas',-55,-87,68,26,15.7,0],
  ['evolutis',-122,-88,31,25,17.1,0],
  ['tecnologias',42,-87,68,26,15.9,0],
  ['nonius',126,-87,68,26,16.3,0],
  // Two weathered roofs beside the car park appear in both aerials.
  // Neither has a verified tenant or public entrance.
  ['eastShed',143,-7,25.4,37.8,4.76,.408],
  ['northShed',177.75,-24,30.15,11.25,4.21,.065],
  ['business',-79,47,52,20,13.3,-Math.PI/2],
  ['conference',-48,29,42,16,10.2,0],
  ['auditorium',-43,64,52,18,14.4,0],
  ['genesis',56,41,62,23,8.35,Math.PI],
  ['labs',49,77,54,24,8.1,0],
  ['workshops',59,107.5,72,23,5.25,0],
  ['link',86.75,67.5,10.5,29,9.8,0],
  ['labReturn',95,77.5,6,9,9.8,0],
  ['rearWing',104.4,99.55,19,8.9,5.41,0],
  ['infineon',...infineonFrame(0,0),54,36,9.3,infineonAngle],
  ['infineonWest',...infineonFrame(-16.5,20.5),21,5,9.3,infineonAngle],
  ['infineonEast',...infineonFrame(21,20.5),12,5,9.3,infineonAngle],
  ['annex',...infineonFrame(-37,11.5),20,20,6.4,infineonAngle],
  // White plant roof, red sheet roof and the long dark roof beyond the
  // south parking row. Only the outlines are clear in the aerial views.
  ['plantShed',124.3,131.3,9.3,15.4,3.54,infineonAngle],
  ['redShed',155.4,140.6,4.6,9.1,2.69,-.056],
  ['yardShed',188.1,131.7,26.8,9.76,3.31,infineonAngle],
  ['porter',11.7,147,5.6,5.3,3.54,0]
].map(([id,x,z,width,depth,height,a])=>{
  const ring=rect(x,z,width,depth,a);
  // The upper storey spans the open gallery along the courtyard.
  if(id==='conference'){
    const door=conferenceDoor,north=door.z-door.width/2,south=door.z+door.width/2;
    ring.splice(6,0,door.x,north,door.x-door.depth,north,door.x-door.depth,south,door.x,south);
    const {width:w,depth:d}=conferenceGallery;
    const front=z+depth/2;
    ring.push(x+w/2,front,x+w/2,front-d,x-w/2,front-d,x-w/2,front);
  }
  return {id,x,z,width,depth,height,a,ring};
})
  .concat(criticalBlocks);

export const courts=[[-127,-25,38,19],[-135,46,16,31],[-115,46,16,31],[-150,46,10,20]];
// Straight panels with openings at the paths and on both sides of each
// net. Keep the playing surfaces accessible even with every fence solid.
export const sportsFences=[],floodlights=[];
for(const [i,[x,z,w,d]] of courts.entries()){
  const l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2;
  for(const end of [n,s]){
    if(i===1&&end===n||i===0&&end===s){
      sportsFences.push([l,end,x-1.6,end,i],[x+1.6,end,r,end,i]);
    }else sportsFences.push([l,end,r,end,i]);
  }
  for(const side of [l,r]){
    if(!i)sportsFences.push([side,n,side,s,i]);
    else sportsFences.push([side,n,side,z-6.4,i],[side,z-3.6,side,z+3.6,i],[side,z+6.4,side,s,i]);
    if(i===1||i===2)for(const dz of [-9,9])floodlights.push([side,z+dz]);
  }
}
// Centre and rotation of the crossing, in the campus frame.
export const zebras=[
  [11,101,0], [11,55,0],[-11,55,0],[-11,23,0],[-9.5,-32,0],[-.5,-32,0],
  ...[-103,-55,-18,7,42,90,126].map(x=>[x,-60,Math.PI/2]),
  ...[7,42,90,126].map(x=>[x,-38,Math.PI/2]),
  [103,20,Math.PI/2+.408],[22,132,Math.PI/2]
];
export const ringSigns=[[15.9,14.4,0],[-14,-14,Math.PI],[19,-5.7,-Math.PI/2]];
export const northShelter={x:-16.28,z:-22.3,width:1.75,depth:6.4};
export const noEntry=[4.5,-64.7];
// Timber shade and recycling station on the Evolutis forecourt.
export const evolutisCrossing=[-101.32,-65.1];
export const pergola={x:-136.1,z:-68.8,width:6.52,depth:3.34};
export const pergolaPosts=[-1,1].flatMap(s=>[-1,1].map(t=>
  [pergola.x+s*pergola.width/2,pergola.z+t*pergola.depth/2]));
export const recyclingBank=[-1,0,1].map(i=>[-108.66+i*1.35,-69.15]);
// The signs sit outside the swept width of cars and the pedestrian verges.
export const parkingSigns=[[24.4,125.9,Math.PI/2],[36.3,137.9,Math.PI/2],
  [...infineonFrame(-30,25.9),infineonAngle+Math.PI/2],[...infineonFrame(29,26.5),infineonAngle+Math.PI/2]];
export const pathLights=[[30,57.3],[40,57.3],[50,57.3],[60,57.3],[70,57.3],[76.6,63],[76.6,72],[76.6,81]];
export const courtBeds=[[35,60.9,9,2.7],[56,60.9,10,2.7],[70,60.9,8,2.7],[23.6,41,2,12]];
export const bust=[24.3,53.05];
export const streetSigns=[[-14.5,-67,0,'Rua da Ciência'],[20,6,.22,'Rua do Saber'],[4,77,0,'Avenida do Parque'],[40,121,0,'Rua do Conhecimento']];
export const parking=[
  // first bay, count, angle along the row
  [-88,-54,10,0],[-47,-54,11,0],[17,-54,9,0],[46,-54,4,0],[70,-54,7,0],[94,-54,11,0],[130,-54,8,0],
  [17,-44,9,0],[46,-44,4,0],[70,-44,7,0],[94,-44,11,0],[130,-44,8,0],
  [16,-25,41,0],[16,-13,12,0],[59,-13,8,0],[90,-13,14,0],
  [-5,21,11,Math.PI/2],[5,21,11,Math.PI/2],
  [70.7,13.7,10,.408],[...criticalFrame(37,37.3),7,.408],[...criticalFrame(5.8,37.3),12,.408],
  [...criticalFrame(-20.45,-35.57),4,.408],
  [40,138,18,0],[27,126,22,0],
  [...infineonFrame(-47,26.5),3,infineonAngle],[...infineonFrame(-27,26.5),9,infineonAngle],
  [...infineonFrame(12,26.5),6,infineonAngle],[...infineonFrame(-42,38.5),24,infineonAngle],
  [...infineonFrame(30,-13),13,infineonAngle+Math.PI/2],[...infineonFrame(42,-9),12,infineonAngle+Math.PI/2],
  [...infineonFrame(-61.5,-1),10,infineonAngle+Math.PI/2]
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
row('tree',-15,-38,0,-13,2);
row('tree',-5,-69,0,-9,4,0,.58);
row('tree',-5,-45,0,-8,2,0,.55);
row('tree',-5,-20,0,-7,2,0,.56);
row('tree',-102,-49,11,0,4);
row('tree',-29,-49,10,0,2);
row('tree',-92,-68,12,0,3,0,.77);
row('tree',-129,-66.8,7.88,0,3,0,.85);
row('pine',-145,-71,0,8,3,0,.91);
row('bench',-137.57,-69.62,2.88,0,2);
row('bin',-131.92,-67.16,0,0,1);
row('tree',-42,-68,12,0,3,0,.77);
row('tree',8,-68,12,0,13,0,.72);
row('tree',21,-49,13,0,1,0,.74);
row('tree',47,-49,13,0,1,0,.74);
row('tree',73,-49,13,0,4,0,.74);
row('tree',132,-49,12,0,2,0,.74);
row('tree',-148,-48,0,11,5);
row('tree',-143,8,11,0,4,0,.85);
row('tree',-150,72,11,0,6);
row('tree',-96,-3,11,0,5,0,1.13);
row('tree',-86,13,12,0,5);
row('pine',-90,-36,12,-1,6,0,1.08);
row('pine',-86,-27,11,-2,3);
row('pine',-88,-7,11,0,5,0,1.13);
row('tree',-49,-11,8,5,3);
row('tree',-32,-12,0,10,3);
row('tree',-149,-105,13,0,11);
row('tree',17,-106,12,0,15);
row('tree',169,-94,0,12,6);
row('tree',169,-10,0,11,3);
row('tree',184,-95,13,0,4);
row('tree',206,-49,0,13,5);
row('tree',228,-79,0,12,7);
row('tree',42,17,11,0,3,0,.84);
row('tree',101,88,0,9,1,0,.79);
// Leave space for the laboratory entrance in the narrow service court.
row('tree',69,92,-10,0,2,0,.68);
row('tree',39,92,-10,0,2,0,.68);
row('tree',39,148,13,0,10);
row('tree',168,147,5,0,22,0,1.16);
row('tree',-158,-10,0,10,8);
row('tree',-98,12,0,10,7);
row('tree',26,9,11,0,4);
row('tree',21,-7,11,0,3,0,.91);
row('tree',71,-6,9,3.8,5,0,.98);
row('tree',31,121,11,0,6,0,.72);
row('tree',123,8,8,3.5,7,0,.86);
for(const [x,z,k] of [[32,19,.78],[-22,42,.86],[-8,42,.78],[23,42,.76]]){
  furniture.push(['tree',...criticalFrame(x,z),0,k]);
}
for(const [x,z,k] of [[20.9,23.1,1.15],[-31.4,24,1.04],[33.5,23,.91]]){
  furniture.push(['pine',...criticalFrame(x,z),0,k]);
}
furniture.push(['tree',...infineonFrame(-1.7,22.9),infineonAngle,.74]);
row('tree',39,143,12,0,5,0,.8);
row('lamp',16,22,0,29,4,Math.PI/2);
row('lamp',-16,8,0,25,3,-Math.PI/2);
row('lamp',-14.4,-44,0,-25,3,-Math.PI/2);
row('lamp',-98,-65,29,0,3);
row('lamp',20,-65,30,0,5);
row('lamp',26,-49,28,0,4,Math.PI);
for(const x of [-50,-30,3,21])furniture.push(['lamp',...infineonFrame(x,42.4),infineonAngle,1]);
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
row('bin',-23.55,31.12,0,0,1);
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
  ['infineon','Edifício Infineon','Business',...infineonFrame(6,28),...infineonFrame(8,18),.104,'A silver-clad building beside the eastern bend of Rua do Conhecimento.']
].map(([id,name,category,u,v,s,t,pitch,info])=>{
  const [x,z]=xy(u,v),[tx,tz]=xy(s,t);
  return {id,name,category,x,z,tx,tz,a:heading(tx-x,tz-z),pitch,info,region:'tecmaia'};
});
