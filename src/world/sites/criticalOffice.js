import {bathroom,lightwell,picnic,longRooms,gardenOffice,vestibule,entranceDoors,flights,kitchenLevel,rearLink,trainingRoom,trainingOffsets,trainingZ} from './critical.js';

// Origin five metres right of the doors, sixteen metres inside. Seat angle
// is the direction of local +Z, matching the game's bench convention.
export const officeX=15.62,officeZ=4.2;
export const officeParts=[],officeSeats=[];
const side=Math.PI/2,both=[-1,1];
function part(kind,x,z,w,d,h,a=0){
  officeParts.push({kind,x,z,w,d,h,a});
}
function seat(x,z,a,h=.51){
  officeSeats.push({x,z,a,lift:h-.51});
}
// Looking towards the desk, the open double doors are immediately to
// its left. The fire hose is on the wall returning towards the camera.
export const officeDoor={x:-.47,left:10.23,right:12.19,height:2.24};
const {x:jamb,left,right}=officeDoor;
part('deskWall',jamb,(16+right)/2,.24,16-right,3);
part('deskWall',jamb,(left+9.16)/2,.24,left-9.16,3);
part('deskWall',-2.04,9.16,3.38,.24,3);
part('fireCabinet',-2.67,9.27,.81,.24,1.83);
export const deskZ=13.94;
part('desk',-2.44,deskZ,3.72,.96,1.17,side);
part('monitor',-1.92,deskZ+.22,1.15,.16,1.31,side);
part('deskChair',-1.29,deskZ+.22,.54,.56,1.34);
for(const z of [left,right])part('leaf',jamb-(right-left)/4,z,(right-left)/2,.24,officeDoor.height);
part('umbrellaStand',-5.46,18.23,1.19,.33,.86);
part('staff',12.84,-9.98,.51,.46,1.8,-side);
part('staff',12.85,-8.86,.51,.46,1.8,Math.PI);
part('staff',4.72,-15.11,.51,.46,1.8,Math.PI);
part('kiosk',-8.39,10.31,1.08,.7,1.42,-.65);
export const waitingChairs=[-8.37,-6.88];
export const chairZ=8.39,chairMid=(waitingChairs[0]+waitingChairs[1])/2;
for(const x of waitingChairs){
  part('chair',x,chairZ,.83,.83,1);
  seat(x,chairZ,0,.46);
}
part('sideTable',chairMid,chairZ,.58,.48,.48);
export const waitingWall=flights.divider-officeZ-.11;
export const sofa={x:-8.72,z:waitingWall-.43,w:2.99,d:.84};
part('settee',sofa.x,sofa.z,sofa.w,sofa.d,.83);
for(const offset of [-.19,.79])seat(sofa.x+offset,sofa.z-.23,Math.PI,.46);
export const sofaReturn={x:sofa.x-(sofa.w-sofa.d)/2,z:sofa.z-sofa.d/2-1.29,w:2.58};
part('setteeReturn',sofaReturn.x,sofaReturn.z,sofaReturn.w,sofa.d,.86,-side);
for(const offset of [-.85,0,.85])seat(sofaReturn.x+.19,sofaReturn.z+offset,-side,.46);
part('glassTable',sofaReturn.x+1.71,sofaReturn.z+.42,1.37,.61,.41,-side);
part('return',5.25-officeX,17.475-officeZ,.24,2.65,3);
for(const [x,z] of [[5.74,14.31],[9.28,19.67],[-9.2,5.94],[-9.2,-6.29],[1.67,-3.57]]){
  part('plant',x-officeX,z-officeZ,.71,.71,2);
}
const boothX=-8.37-officeX;
for(const z of [-3.8-officeZ,3.2-officeZ]){
  part('booth',boothX,z,1.03,1.75,.824,-side);
  part('back',boothX-1.19,z,.24,3.2,2.85);
  for(const s of both){
    part('side',boothX,z+s*1.41,2.52,.38,2.85);
    part('cushion',boothX,z+s*1.032,2.21,.642,.538);
    seat(boothX+.62,z+s*1.032,s>0?Math.PI:0,.538);
  }
}
part('porthole',boothX,-.3-officeZ,3.8,1.05,2.85,-side);
export function bank(x,z,add=part,chair=seat){
  add('work',x,z,4.76,1.52,.78);
  add('monitors',x,z,4.72,.57,1.35);
  for(const s of both)for(const u of [-1.56,0,1.56]){
    add('swivel',x+u,z+s*1.12,.63,.61,.72);
    add('backrest',x+u,z+s*1.372,.51,.09,1.204);
    chair(x+u,z+s*1.12,s>0?Math.PI:0);
  }
}
// Hall coordinates transcribed from the first memory sketch.
export const deskBanks=[
  [13.97,-3.18],[12.72,8.15],[24.42,-8.54],[24.67,-3.93],[18.72,8.14],[25.17,8.14],
  [25.17,13.65],[14.22,-8.93],[-15.09,-7.05],[-15.09,-1.33],[-22.28,-7.05],
  [-22.34,-1.33],[-22.28,-14.05],[-7.09,-19.8],[-7.09,-14.08],[-14.28,-19.8],
  [-14.34,-14.08],[-22.03,-20.05],[-6.84,-25.8],[-14.03,-25.8],[-21.78,-26.05]
];
for(const [x,z] of deskBanks)bank(x-officeX,z-officeZ);
export const trainingParts=[];
{
  const {left,right,front,back,door,platform}=trainingRoom;
  const x=(left+right)/2;
  const add=(kind,x,z,w,d,h,a=0)=>trainingParts.push({kind,x,z,w,d,h,a});
  for(const z of [front,back])add('trainingWall',x,z,right-left,.24,3);
  for(const [a,b] of [[front,door[0]],[door[1],back]])
    add('trainingPartition',right,(a+b)/2,.24,b-a,3);
  add('lectern',x,platform-.51,2.38,.67,1.23);
  add('plant',left+.42,back-.5,.59,.59,1.93);
  for(const s of both)for(const z of [5.62,7.15,8.68]){
    add('trainingTable',x+s*.886,z,.61,1.48,.76);
    for(const k of both)add('trainingChair',x+s*1.485,z+k*.376,.51,.5,.884,s*side);
  }
}
for(const offset of trainingOffsets)for(const p of trainingParts){
  const x=offset+p.z-officeX,z=trainingZ-p.x-officeZ,a=p.a-side;
  // Adjacent suites share the same end wall.
  if(p.kind==='trainingWall'&&offset===trainingOffsets[2]&&p.z===trainingRoom.back)continue;
  part(p.kind,x,z,p.w,p.d,p.h,a);
  if(p.kind==='trainingChair')seat(x,z,a,.461);
}
part('lounge',-4.72-officeX,-1.76-officeZ,6.12,1.02,1,side);
for(let i=-2;i<=2;i++)seat(-4.62-officeX,-1.76-officeZ+i*6.12/5,-side,.48);
part('screen',.68-officeX,-.64-officeZ,2.01,.71,1.96,side);
part('coffee',-1.75-officeX,-.79-officeZ,1.36,.79,.51,side);
export const meetings=[[12.68,2.44,-side],[26.32,2.31,side]];
for(const [u,v,a] of meetings){
  const x=u-officeX,z=v-officeZ;
  part('meeting',x,z,1.2,3.77,.815,a);
  part('display',x+Math.sign(a)*2.88,z,2.82,.24,2.52,a);
  for(const s of both)for(const t of [-1.15,0,1.15]){
    part('conference',x+t,z+s*.89,.57,.53,1.05,a);
    seat(x+t,z+s*.89,s>0?Math.PI:0,.522);
  }
}
for(const [l,r] of [[9.25,16.75],[22.25,29.6]]){
  part('partition',(l<10?r:l)-officeX,2.375-officeZ,5.25,.24,2.52,side);
  for(const z of [-.25,5]){
    const door=l<10?15.25:z===5?23.5:23.25;
    for(const [a,b] of [[l,door-.55],[door+.55,r]])
      part('partition',(a+b)/2-officeX,z-officeZ,b-a,.24,2.52);
  }
}
// The recessed bathroom front leaves a level route beside the lightwell.
{
  const {left,right,back,front,door,opening}=bathroom;
  for(const [a,b] of [[back,door-opening/2],[door+opening/2,front]])
    part('bathWall',right-officeX,(a+b)/2-officeZ,.24,b-a,3);
  part('bathWall',left-officeX,(back+front)/2-officeZ,.24,front-back,3);
  part('bathWall',(left+right)/2-officeX,back-officeZ,right-left,.24,3);
  part('bathLeaf',right-.56-officeX,door+.49-officeZ,.95,.07,2.18);
  part('basin',-.69-officeX,11.69-officeZ,.77,.49,.89);
  part('toilet',-1.68-officeX,12.76-officeZ,.79,.51,.8);
}
part('kitchen',.53-officeX,16.55-officeZ,2.38,.938,.984,side);
part('appliances',.2-officeX,18.69-officeZ,1.9,.826,2.74,side);
part('cabinet',-1.43-officeX,16.8-officeZ,1.42,.94,1.48,side);
const {start,upStart,well,divider,front,back}=flights;
for(const [x,z,w,d] of [[(upStart+well)/2,back,upStart-well,.24],
  [3.825,16.25,2.85,.24],[3.25,18.8,4,.24],[1.25,17.525,.24,2.55],
  [2.4,19.4,.24,1.2],[3.825,19.75,2.85,.24],[(5.25+start)/2,divider,start-5.25,.24],
  [5.25,19.275,.24,.95],[2.4,-6.925,.24,5.65],[9.2,-6.925,.24,5.65],[5.8,-9.75,6.8,.24]])
  part('wall',x-officeX,z-officeZ,w,d,3);
part('smallTable',3.65-officeX,17.52-officeZ,1.84,.77,kitchenLevel+.8);
export const diningTables=[[-5.7,16.27],[-11.15,16.57],[-16.6,16.27],[-22.05,16.57]];
for(const [u,v] of diningTables){
  const x=u-officeX,z=v-officeZ;
  part('dining',x,z,3.85,1.01,.81);
  part('endBench',x+2.18,z+.474,.52,1.359,.47);
  for(const s of both){
    part('banquette',x,z+s*.91,3.84,.49,.5);
    for(const i of [-1,0,1])seat(x+i*1.25,z+s*.91,s>0?Math.PI:0,.51);
  }
}
part('counter',-14.86-officeX,19.57-officeZ,24.52,.62,1.1);
part('panelling',-13.25-officeX,13.93-officeZ,22.64,.52,3.02);
part('television',-26.18-officeX,16.93-officeZ,.43,1.39,1.68);
export const stools=[-7.82,-8.54,-12.66,-15.47,-16.22,-20.71,-23.32];
for(const x of stools){
  part('stool',x-officeX,18.97-officeZ,.388,.388,.73);
  seat(x-officeX,18.97-officeZ,0,.718);
}
for(const z of [15.66,17.11]){
  part('club',-24.76-officeX,z-officeZ,.78,.85,.82,side);
  seat(-24.76-officeX,z-officeZ,side,.46);
}

// Outdoor furniture on the lightwell deck.
const gx=lightwell.x-officeX,gz=lightwell.z-officeZ;
for(const [x,z] of [[-1.84,2.67],[2.081,2.58],[1.93,-3.87]])part('tree',gx+x,gz+z,.71,.66,2.43);
part('picnic',gx+picnic.x,gz+picnic.z,.73,3.26,.8);
part('round',gx+1.97,gz+5.87,.63,.63,.57);
for(const s of both){
  part('bicycle',gx-2.51+.325*s,gz+2.18,1.76,.46,1.07,s*.13+side);
  part('bench',gx+picnic.x+s*picnic.seatOffset,gz+picnic.z,.395,3.26,.414);
  for(const offset of [-1.27,0,1.27])seat(gx+picnic.x+s*picnic.seatOffset,gz+picnic.z+offset,s*side,.414);
  part('patio',gx+1.97,gz+5.87+s*.964,.81,.81,.89);
  seat(gx+1.97,gz+5.87+s*.964,s>0?Math.PI:0,.445);
}

// Keep walls wider than the 21 cm chase-camera sample spacing. Gaps at
// reception, the glazed return to the lightwell and between the rear piers.
const {x:vx,z:vz,side:span,opening}=vestibule;
const sidelight=(span-opening)/2;
export const officeWalls=[
  [vx-span/2,22.1,.24,1.2],[vx,vz+span/2,span,.24],
  ...entranceDoors.flatMap(({x,z,a})=>both.map(s=>{
    const offset=s*(span-sidelight)/2;
    return a?[x,z+offset,.24,sidelight]:[x+offset,z,sidelight,.24];
  })),
  [20.73,20.2,17.74,.24],
  [29.6,3.8,.24,32.8],[13,-12.6,7.6,.24],[23.815,-12.6,11.57,.24],
  [9.2,lightwell.z,.24,lightwell.depth],
  [3.8,11.6,2.8,.24],[8,11.6,2.4,.24],[5.8,21.55,6.8,.24],
  [2.4,lightwell.z,.24,lightwell.depth],[5.8,-4.1,6.8,.24],
  [2.4,14.325,.24,1.45],[2.4,20.775,.24,1.55],
  [gardenOffice.left,-10.63,.24,38.34],[-12.75,gardenOffice.back,30.3,.24],
  [2.4,-21.2,.24,17.2],[-35,11.07,.24,5.06],[-31.45,13.6,7.1,.24],
  [5.8,rearLink.back,6.8,.24],
  [longRooms.left,16.8,.24,6.4],[-12.75,longRooms.front,30.3,.24],[-12.75,longRooms.back,30.3,.24]
];

// Hall coordinates for the lower room, including the two sides of the
// stairwell. Its open end at the waiting room is the only level transition.
export const lowerWalls=[
  [longRooms.left,16.8,.24,6.4],[-12.75,longRooms.back,30.3,.24],
  [-12.75,longRooms.front,30.3,.24],[well,16.2,.24,5.2],
  [3.825,18.8,2.85,.24],[5.25,19.275,.24,.95],
  [(start+5.25)/2,divider,start-5.25,.24],[(start+well)/2,front,start-well,.24],
  [well,20.775,.24,1.55]
];
export const lowerBanks=[-4.45,-11.03,-17.61,-24.19].map(x=>[x,16.08]);
