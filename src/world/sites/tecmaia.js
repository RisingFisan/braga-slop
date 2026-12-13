import {frame,heading,rect,TAU} from '../../core/math.js';
import {shuttle} from './shuttle.js';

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
export const spine='Avenida do Parque',north='Rua da Ciência',east='Rua do Saber',south='Rua do Conhecimento';
const circle=Array.from({length:16},(_,i)=>[11*Math.cos(i*TAU/16),11*Math.sin(i*TAU/16)]).flat();
// Shared axes for road surfaces, traffic, garage placement and directions.
// Pedestrian paths are kind 8. They connect at the same vertices as the roads.
export const lanes=[
  [spine,7.4,[11,148,11,132,11,103,11,94,11,80,11,55,11,36,11,14,10.16,4.21]],
  [spine,6.8,[-10.16,4.21,-11,19,-11,30,-11,55,-11,70,-7,77,11,94]],
  ['',6.4,[...circle,11,0]],
  [spine,7.4,[-4.21,-10.16,-5,-19,-5,-32,-5,-38,-5,-60,-5,-106]],
  [north,6.5,[-116,-60,-103,-60,-91,-60,-55,-60,-18,-60,-5,-60,13,-60,42,-60,61,-60,90,-60,126,-60,150,-60,157,-57,160,-52,160,-44,157,-40,150,-38,90,-38,61,-38,13,-38,-5,-38]],
  [east,7.2,[11,0,32,0,49,0,61,3,93,17,103,21.3,136,35.6,163,47.3,175,52.5]],
  [south,6.4,[11,132,18,132,55,132,93,132,102,128,112,115,126,112,149,112,156,108,165,87,175,64,175,52.5]],
  ['',6,[61,3,61,-19,61,-38,61,-60],5],
  ['',6,[13,-38,13,-19,61,-19,90,-19,126,-19,131,-23,131,-28,126,-31,90,-31,61,-31,13,-31,13,-38],5],
  ['',5.5,[175,64,202,76,237,91,266,104,271,111,261,135,255,140,243,140,208,125,179,113,156,108],5],
  ['',3.2,[-103,-60,-103,-39,-103,-10,-103,19,-103,51,-118,51],8],
  ['',3.2,[-149,-10,-135,-10,-103,-10,-87,-10,-58,-22,-35,-32,-19,-32,-5,-32],8],
  ['',3,[-135,-10,-135,14,-135,20],8],
  ['',3.1,[-19,-32,-19,-5,-19,19,-11,19],8],
  ['',3.5,[-19,19,-19,30,-11,30,-31,30,-43,30,-43,46,-64,46],8],
  ['',3,[-11,55,11,55,20,55,36,55,64,55,87,55,87,80,87,92],8],
  ['',3,[11,36,20,36,20,55],8],
  ['',3,[-55,-60,-55,-72],8],
  ['',3,[42,-60,42,-72],8],
  ['',3,[126,-60,126,-72],8],
  ['',3,[103,21.3,99,31,96,39,96,55,96,80,87,80],8],
  ['',3.5,[136,35.6,131,46.8],8],
  ['',3,[202,76,197,88],8]
];

// A local +Z façade always faces the approach. Keep the Génesis units
// separate so the Critical frontage can later own a doorway and an interior.
export const criticalAngle=Math.PI+.408;
export const criticalFrame=frame(129,65,criticalAngle);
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
  ['labs',53,69,60,21,8.1,0],
  ['workshops',59,107,72,23,8.6,0],
  ['link',90,69,8,22,6.8,0],
  ['critical',129,65,59,35,8.7,criticalAngle],
  ['studio',...criticalFrame(-15,-25),29,15,7.6,criticalAngle],
  ['infineon',238,101,58,43,10.3,criticalAngle],
  ['annex',198,99,22,20,8.6,.408],
  ['porter',11.7,147,5.6,5.3,3.54,0]
].map(([id,x,z,width,depth,height,a])=>({id,x,z,width,depth,height,a,ring:rect(x,z,width,depth,a)}));

export const courts=[[-127,-25,38,19],[-135,46,16,31],[-115,46,16,31]];
export const parking=[
  // first bay, count, angle along the row
  [-88,-54,10,0],[-47,-54,11,0],[17,-54,14,0],[70,-54,19,0],[130,-54,9,0],
  [17,-44,13,0],[70,-44,20,0],[130,-44,9,0],[18,-25,14,0],[68,-25,20,0],
  [-5,21,11,Math.PI/2],[5,21,11,Math.PI/2],
  [71,13,10,.408],[110,31,8,.408],[143,45.3,9,.408],
  [40,138,18,0],[27,126,22,0],[180,120,23,.408]
];
export const stride=2.74;
export const terraces=[[-60,41],[-54,41],[-60,50],[-54,50],
  ...[-9,9].map(u=>criticalFrame(u,20.8)),
  ...[5,12,19].map(u=>criticalFrame(u,-22))];

// Foreground planting and furniture along the main walks.
export const furniture=[];
function row(kind,x,z,dx,dz,n,a=0,scale=1){
  for(let i=0;i<n;i++)furniture.push([kind,x+i*dx,z+i*dz,a,scale]);
}
row('tree',-3,13,0,10,6,0,.92);
row('tree',4,15,0,10,6,0,.85);
row('tree',17,12,0,11,4,0,.86);
row('tree',17,62,0,11,6,0,.86);
row('tree',-16,40,0,9,4,0,.92);
row('tree',-14,-12,0,-13,4);
row('tree',-99,-49,10,0,9);
row('tree',-92,-68,12,0,3,0,.77);
row('tree',-42,-68,12,0,3,0,.77);
row('tree',8,-68,12,0,13,0,.72);
row('tree',21,-49,13,0,10,0,.74);
row('tree',-158,-10,0,10,8);
row('tree',-98,12,0,10,7);
row('tree',26,9,11,0,4);
row('tree',31,121,11,0,6,0,.72);
row('tree',123,8,8,3.5,8,0,.86);
row('tree',193,54,10,4.32,8,0,.82);
row('lamp',16,22,0,29,4,Math.PI/2);
row('lamp',-16,8,0,25,3,-Math.PI/2);
row('lamp',-12,-19,0,-25,4,-Math.PI/2);
row('lamp',-100,-65,30,0,9);
row('lamp',27,-33,30,0,4,Math.PI);
row('lamp',72,2,23,10,5,.408);
row('lamp',36,144,31,0,3,Math.PI);
row('bench',-23,-13,0,12,3,Math.PI/2);
row('bench',-78,-47,13,0,4);
row('bench',-71,-20,11,-4.5,3,-.395);
row('bench',-43,39,0,12,2,Math.PI/2);
row('bench',25,24,11,0,3,Math.PI);
row('bin',-21,8,0,-24,2);
row('charger',68,143,12,0,2,Math.PI);

export const campusPlaces=[
  ['tecmaia','TecMaia · Portaria','Transport',16,140,10,73,.026,'The park entrance on Rua Engenheiro Frederico Ulrich. The shuttle beside the gate goes back to Minho Center.'],
  ['critical','Critical Manufacturing','Business',123,24,136,49,.083,'The former factory wing of Edifício Génesis has long roof lights, a sheltered entrance and a garden terrace.'],
  ['adidas','Adidas · Matchpoint','Business',-45,-48,-56,-75,.158,'Four tiers of blue glass overlook Rua da Ciência. Look for the giant lettering across the upper windows.'],
  ['rotunda','Rotunda Cidade da Maia','Garden',-5,16,0,0,.138,'An umbrella pine marks the junction of Avenida do Parque and Rua do Saber.'],
  ['business','TecMaia Business Center','Business',-19,44,-59,45,.11,'Flagpoles mark the opening into the white courtyard, with the auditorium on the south side.'],
  ['genesis','Edifício Génesis','Business',29,15,43,30,.069,'Low connected wings, planted walks and courtyards recall the park’s industrial origins.'],
  ['courts','Ténis e Padel','Sport',-128,19,-130,46,.008,'The courts sit west of the Business Center, across the gardens from the football pitch.'],
  ['evolutis','Edifício Evolutis','Business',-110,-54,-122,-76,.19,'Bands of coloured sunshades wrap the corner at the west end of Rua da Ciência.'],
  ['tecnologias','Edifício Tecnologias · Synopsys','Business',34,-48,42,-75,.16,'Long white bands shade the ribbon windows facing the central car park.'],
  ['nonius','Infineon · Nonius','Business',119,-48,126,-75,.14,'Blue windows and projecting concrete ledges mark the east end of the row of offices.'],
  ['infineon','Edifício Infineon','Business',187,81,213,94,.12,'A silver-clad building beside the eastern bend of Rua do Conhecimento.']
].map(([id,name,category,u,v,s,t,pitch,info])=>{
  const [x,z]=xy(u,v),[tx,tz]=xy(s,t);
  return {id,name,category,x,z,tx,tz,a:heading(tx-x,tz-z),pitch,info,region:'tecmaia'};
});
