import {firstGuide} from './firstGuide.js';
import {meetingStair,meetingWalls,meetingRails} from '../../src/world/sites/criticalMeetings.js';
import {groundWalls,upperWalls,stairDivider,linkStair,genesisDoor} from '../../src/world/sites/criticalLink.js';
import {criticalLocal,criticalAngle,criticalBlocks,flights,downTreads,kitchenTreads,officeWindows,kitchenWindows,
  longRooms,trainingRoom,trainingOffsets,trainingZ,yardHedges,shopBays} from '../../src/world/sites/critical.js';
import {officeParts,officeWalls,officeX,officeZ,lowerWalls,lowerBanks,bank} from '../../src/world/sites/criticalOffice.js';
import {blocks,terraces,furniture} from '../../src/world/sites/tecmaia.js';
import {round} from './plan.js';

// Keep oblique courtyard wings in their own frames until the final conversion.
// A bounding rectangle would cover part of the café garden.
const names={
  expeditors:'Main hall',dispatch:'Side wing',loading:'Loading bay',southLink:'Rear link',
  rearWing:'Rear wing',labReturn:'Return',link:'Corridor',labs:'Labs',workshops:'Workshops',genesis:'Génesis'
};
export const wings=blocks.filter(b=>Object.hasOwn(names,b.id)).map(({id,ring})=>{
  const points=[];
  for(let i=0;i<ring.length;i+=2)points.push(criticalLocal(ring[i],ring[i+1]));
  return {id,name:names[id],points,outer:['labs','workshops','genesis'].includes(id)};
});
export const officeAreas=criticalBlocks.filter(b=>['critical','reception','patioLink'].includes(b.id)).map(b=>b.hall);
export const wingAngle=round(Math.PI-criticalAngle);
const inYard=(x,z)=>x>2.4&&x<34&&z< -12.6&&z> -40;

const labels={
  bathLeaf:'Bathroom door',bathWall:'Bathroom wall',meetingStair:'Meeting room stairs',
  work:'Desk bank · 6 seats',desk:'Reception desk',leaf:'Door leaf',trainingChair:'Training chair',
  chair:'Armchair',conference:'Meeting chair',meeting:'Meeting table',swivel:'Desk chair',
  setteeReturn:'Sofa return',return:'Sofa wall',garden:'Green wall',round:'Round table',
  dining:'Dining table',plant:'Plant',patio:'Patio chair',spiral:'Spiral stairs',
  linkStair:'Corridor stairs',genesisDoor:'Génesis door',up:'Kitchen steps',down:'Lower stairs',parasol:'Café parasol',stage:'Stage edge',
  side:'Booth side',back:'Booth back',booth:'Booth table',coffee:'Coffee table'
};
const walls=['wall','bathWall','partition','trainingWall','trainingPartition','deskWall','return','kioskWall','divider','rail','stage'];
function category(type){
  if(walls.includes(type))return 'wall';
  if(['work','desk','trainingTable'].includes(type))return 'desk';
  if(['up','down','spiral','linkStair','meetingStair'].includes(type))return 'stairs';
  if(type==='leaf'||type==='genesisDoor'||type==='bathLeaf')return 'door';
  if(type==='window')return 'window';
  return 'furniture';
}

// The desk, monitors and six chairs form one movable workstation bank.
export const bankParts=[];
bank(0,0,(kind,x,z,w,d)=>bankParts.push({kind,x,z,w,d}),()=>{});
const bankW=2*Math.max(...bankParts.map(p=>Math.abs(p.x)+p.w/2));
const bankD=2*Math.max(...bankParts.map(p=>Math.abs(p.z)+p.d/2));
function originals(lower,mezzanine=false){
  const map=new Map();
  function add(type,x,z,w,d,a=0){
    const kind=category(type);
    const quarters=Math.round(a/(Math.PI/2)),angle=round(a-quarters*Math.PI/2);
    let turn=(quarters+4)%4;
    if(turn%2)[w,d]=[d,w];
    if(kind==='wall'||kind==='window')turn=d>w?1:0;
    x=round(x);z=round(z);
    const source=type+'@'+x+','+z;
    const label=labels[type]??type[0].toUpperCase()+type.slice(1).replace(/[A-Z]/g,m=>' '+m.toLowerCase());
    if(map.has(source))throw Error('Duplicate office object '+source);
    map.set(source,{source,kind,x,z,w:round(w),d:round(d),turn,approx:false,label,notes:''});
    if(angle)map.get(source).angle=angle;
  }
  if(!lower){
    const {x,half,start,end}=meetingStair;
    add('meetingStair',x,(start+end)/2,half*2,end-start);
  }
  if(mezzanine){
    for(const p of meetingWalls)add('partition',...p);
    for(const p of meetingRails)add('rail',...p);
    for(const {kind,x,z,w,d,a} of officeParts)if(['meeting','conference','display'].includes(kind))
      add(kind,x+officeX,z+officeZ,w,d,a);
    return map;
  }
  for(const p of lower?lowerWalls:officeWalls)add('wall',...p);
  const {start,upStart,upFront,upEnd,downEnd,back,front,divider}=flights;
  add('down',(start+downEnd)/2,(divider+front)/2,start-downEnd,front-divider);
  if(lower){
    for(const x of shopBays)add('window',x,longRooms.front,3.994,.14);
    for(const [x,z] of lowerBanks)add('work',x,z,bankW,bankD);
  }else{
    add('up',(upStart+upEnd)/2,(back+upFront)/2,upStart-upEnd,upFront-back);
    const t=trainingRoom;
    for(const offset of trainingOffsets)add('stage',offset+t.platform,trainingZ-(t.left+t.right)/2,.1,t.right-t.left);
    for(const {x,z,w} of officeWindows)add('window',x,z,w,.14);
    for(const x of kitchenWindows)add('window',x,longRooms.front,1.046,.14);
    for(const {kind,x,z,w,d,a} of officeParts){
      if(['staff','backrest','monitor','monitors','swivel'].includes(kind))continue;
      if(kind==='work')add(kind,x+officeX,z+officeZ,bankW,bankD);
      else add(kind,x+officeX,z+officeZ,w,d,a);
    }
    for(const p of yardHedges)add('hedge',...p);
    for(const p of terraces){
      const [x,z]=criticalLocal(...p);
      if(inYard(x,z))add('parasol',x,z,3.52,3.52);
    }
    for(const [type,u,v] of furniture){
      const [x,z]=criticalLocal(u,v);
      if(!inYard(x,z))continue;
      if(type==='tree')add(type,x,z,2.4,2.4);
      if(type==='bench')add(type,x,z,1.8,.55);
      if(type==='bin')add(type,x,z,.55,.55);
    }
  }
  function courtyard(type,u,v,w,d){
    const [x,z]=criticalLocal(u,v);
    add(type,x,z,w,d,wingAngle);
  }
  for(const p of lower?groundWalls:upperWalls)courtyard('wall',...p);
  courtyard('wall',...stairDivider);
  const {left,right,start:bottom,end:top}=linkStair;
  courtyard('linkStair',(left+right)/2,(top+bottom)/2,right-left,top-bottom);
  if(lower)courtyard('genesisDoor',genesisDoor,52.5,2,.17);
  return map;
}

export const stepCounts={up:kitchenTreads.length,down:downTreads.length,meetingStair:meetingStair.count};
const current=[originals(false),originals(true),originals(false,true)];
const first=firstGuide.map(rows=>new Map(rows.map(([type,x,z,w,d,turn,angle])=>{
  const source=type+'@'+x+','+z;
  const label=labels[type]??type[0].toUpperCase()+type.slice(1).replace(/[A-Z]/g,m=>' '+m.toLowerCase());
  return [source,{source,kind:category(type),x,z,w,d,turn,approx:false,label,notes:'',...(angle?{angle}:{})}];
})));
export let layouts=current;
export function selectGuide(plan){
  layouts=plan.guide===1?first:current;
}
export const originalGuide=()=>layouts===first;
export const symbol=item=>item.copyOf??item.source?.split('@')[0];
export function unchanged(item,level){
  const base=layouts[level]?.get(item.source);
  return !!base&&base.angle===item.angle&&Object.keys(base).every(k=>base[k]===item[k]);
}

// Live editing uses one list for all objects. Keep the saved reference sparse
// so untouched furniture doesn't become a claim about the remembered office.
export function populate(plan){
  selectGuide(plan);
  plan.floors.forEach((f,i)=>{
    const used=new Set([...f.removed,...f.items.map(item=>item.source)]);
    for(const [key,item] of layouts[i]??[])if(!used.has(key))f.items.push({...item});
  });
  return plan;
}
export function reference(plan){
  return {...plan,floors:plan.floors.map((f,i)=>({...f,items:f.items.filter(item=>!unchanged(item,i))}))};
}
