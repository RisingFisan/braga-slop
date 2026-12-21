import {genesisDoor} from './criticalLink.js';
import {blocks,xy} from './tecmaia.js';
import {bank} from './criticalOffice.js';

// The owner confirmed both rooms are on the ground floor of Génesis,
// facing CM parking across Rua do Saber. The suite's extent is estimated.
// Coordinates follow the park axes from the centre of the building.
export const wing=blocks.find(b=>b.id==='genesis');
const half=wing.width/2,end=wing.depth/2,quarter=Math.PI/2;
export const suite={left:-3.8,right:half,front:-end,back:end,ceiling:3.98};
export const suiteParts=[],suiteSeats=[],facades=[];
function part(kind,x,z,w,d,h=suite.ceiling,a=0){
  suiteParts.push({kind,x,z,w,d,h,a});
}
function seat(x,z,a,h=.51){
  suiteSeats.push({x,z,a,lift:h-.51});
}
export function inSuite(x,z){
  return x>=wing.x+suite.left&&x<=wing.x+half&&Math.abs(z-wing.z)<=end;
}

// Every wall is oriented with +Z outside. Use the same spans for the
// apertures in the shell, transparent panes, daylight and solid jambs.
part('core',(suite.left-half)/2,0,half+suite.left,wing.depth,wing.height);
for(const side of [0,1,2]){
  const east=side===1,north=side===0;
  const x=east?half-.12:0,z=east?0:(north?-1:1)*(end-.12);
  const a=east?-quarter:north?Math.PI:0;
  const l=east?-end:north?-half:suite.left,r=east?end:north?-suite.left:half;
  const width=east?wing.depth:wing.width,n=Math.floor(width/4.7),pitch=width/n;
  const openings=[];
  if(east)part('wall',x,z,.24,wing.depth);
  else{
    const w=north?3.86:3.07;
    openings.push({u:0,w,low:0,top:2.98,door:true});
    const exit=genesisDoor-wing.x;
    const spans=north?[[suite.left,-1],[1,half]]:[[suite.left,-1],[1,exit-1],[exit+1,half]];
    for(const [i,j] of spans)part('wall',(i+j)/2,z,j-i,.24);
  }
  for(let i=0;i<n;i++){
    const u=(i-(n-1)/2)*pitch;
    if(!east&&(north?u>=0:u<=0))continue;
    if(!east&&!north&&Math.abs(u+wing.x-genesisDoor)<.01){
      openings.push({u,w:2,low:0,top:2.55,door:true});
    }else if(north){
      const left=u-pitch/2+.088,right=Math.min(-4.4,u+pitch/2-.088);
      openings.push({u:(left+right)/2,w:right-left,low:.09,top:3.15});
    }else openings.push({u,w:east?2.58:1.29,low:.66,top:3.42});
  }
  openings.sort((p,q)=>p.u-q.u);
  facades.push({x,z,a,l,r,openings,north});
}

export const room={left:2.15,right:9.67,front:-2.02,back:8.65,door:2.72,span:1.1};
const {left,right,front,back,door,span}=room,mid=(left+right)/2;
part('partition',left,(front+back)/2,.18,back-front);
for(const z of [front,back])part('partition',mid,z,right-left+.18,.18);
for(const [a,b] of [[front,door-span/2],[door+span/2,back]])part('partition',right,(a+b)/2,.18,b-a);
part('leaf',right-.6,door+span/2-.065,span-.1,.064,2.24);
part('screen',right-.16,door-1.65,.14,1.62,2.54);
// Glazed meeting bay at the parking end of the office aisle.
export const bay={left,right:12.15,front:-7.12,back:front};
part('glass',(left+bay.right)/2,bay.front,bay.right-left,.1,2.79);
part('glass',left,-4.57,5.1,.1,2.79,quarter);
part('glass',bay.right,-4.57,5.1,.1,2.79,quarter);
// Leave the end facing the aisle open at the door.
part('glass',bay.right-.61,front,1.22,.1,2.79);
part('table',mid,-4.65,4.3,1.36,.77);
part('plant',10.18,-.71,.47,.47,1.4);
part('plant',10.22,back-.1,.47,.47,1.4);
part('coatStand',15.74,-10.37,.67,.67,1.78);
part('board',23,-10.38,1.63,.43,1.91);
for(const x of [17.63,24.38])for(const z of [-7.26,-2.42,2.42,7.26])bank(x,z,part,seat);

// Four OSB tiers, with a half step at the open end of each row. Keep the
// walking strip behind each cushion free all the way to the side wall.
const run=1.1,count=4;
export const tiers={left:left+.09,steps:8.4,right:right-.09,front:back-.09-count*run,run,rise:.36,count};
const t=tiers;
for(let i=0;i<t.count;i++){
  const z=t.front+i*t.run+.16,w=t.steps-t.left;
  part('row',t.left+w/2,z,w,.32,.4);
  for(let j=0;j<6;j++)seat(t.left+w*(j+.5)/6,z,Math.PI,.065);
}
export const bench={x:t.left+.28,z:t.front-2.88,length:5.4};
bench.pads=Array.from({length:6},(_,i)=>bench.z+(i-2.5)*.9);
part('return',bench.x,bench.z,.56,bench.length,.425);
for(const z of bench.pads)seat(bench.x+.04,z,-quarter,.425);
export function tierRise(x,z){
  const row=(z-t.front)/t.run;
  if(x<t.left||x>t.right||row<0||row>=t.count)return 0;
  return x<t.steps?(1+Math.floor(row))*t.rise:(1+Math.floor(row*2))*t.rise/2;
}

// The clear strip behind each cushion is narrower than a routing cell.
// Follow the row out to the steps, then turn around the open door leaf.
export function tierExit(x,z){
  if(!tierRise(x,z))return null;
  const steps=(t.steps+t.right)/2,landing=t.front-.47,turn=t.steps-.51;
  const path=[];
  if(x<t.steps)path.push([steps,z]);
  path.push([steps,landing],[turn,landing],[turn,door],[right+1,door]);
  return path.map(([u,v])=>{
    const [x,z]=xy(wing.x+u,wing.z+v);
    return {x,z,level:null};
  });
}
