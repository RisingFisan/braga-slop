import {criticalLocal,yardBridge} from './critical.js';

// Both flights face the Génesis end. Switch storeys on the shared landing.
export const linkStair={left:81.5,split:83.6,right:85.7,start:54.6,turn:59.02,end:61.4,count:13};
export const linkFloors=[[81.5,92,52.5,73],[81.5,98,73,95.1],[81.5,94.9,95.1,104]];
export const recreation=[94.9,113.9,95.1,104];
export const inLink=(u,v)=>u>=81.5&&u<=92&&v>=52.5&&v<=95.1;
const {left,split,right,start,turn,end,count}=linkStair;
export const onLinkStair=(u,v)=>u>=left&&u<=right&&v>=start&&v<=end;
export function linkFraction(u,v){
  const n=Math.min(count,1+Math.floor(count*(v-start)/(turn-start)));
  return u<split?1-n/(2*count):n/(2*count);
}
export function onBridge(u,v){
  const [x,z]=criticalLocal(u,v);
  return x>=29&&u>=91.5&&Math.abs(z-yardBridge.z)<=yardBridge.depth/2;
}
export function onUpperLink(u,v){
  return onBridge(u,v)||[...linkFloors,recreation].some(([l,r,a,b])=>u>=l&&u<=r&&v>=a&&v<=b);
}
export const genesisDoor=56+6*62/13;
export const linkDoors=[76.7,87.6];
const xWall=(x,a,b)=>[x,(a+b)/2,.24,b-a];
const zWall=(z,a,b)=>[(a+b)/2,z,b-a,.24];
const common=[xWall(81.5,52.5,95.1),xWall(right,start,end),zWall(end,left,right)];
export const stairDivider=xWall(split,start,turn);
export const groundWalls=[...common,zWall(52.5,81.5,genesisDoor-1),zWall(52.5,genesisDoor+1,92),
  xWall(92,52.5,95.1),zWall(95.1,81.5,92),zWall(start,left,split)];
export const upperWalls=[...common,zWall(52.5,81.5,92),zWall(start,split,right),
  xWall(92,52.5,58.74),xWall(92,62.74,73),
  zWall(73,92,98),xWall(98,73,95.1),zWall(82,92,98),
  xWall(92,73,75.7),xWall(92,77.7,86.6),xWall(92,88.6,95.1),
  xWall(81.5,95.1,104),zWall(95.1,98,113.9),xWall(94.9,95.1,98.4),xWall(94.9,100.6,104),
  xWall(113.9,95.1,104),zWall(104,81.5,113.9)];
// Terminate each side at the oblique junction with the corridor.
export const bridgeSides=[-1,1].map(s=>{
  const z=yardBridge.z+s*1.834;
  const end=criticalLocal(92,60.74)[0]+s*1.834*Math.tan(.408);
  return {x:(29.6+end)/2,z,width:end-29.6,end};
});
