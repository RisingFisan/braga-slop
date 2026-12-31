import {world} from './world.js'
import type {Point} from './lanes.js'
import {walk,loop,west,east,pickup,bay,distance} from './world/itineraries.js'
export {walk,loop,pickup,bay,distance}
export {profileKey,decodeProfile,type Profile,type Pose} from './game/profile.js'

const centre=world.centre
export const reward=12
export type Stage='free'|'walk'|'collect'|'drive'|'park'|'counter'
export type Progress={stage:Stage;index:number;paid:number}
export const initial:Progress={stage:'free',index:0,paid:0}
export type Trip={p:Point;driving:boolean;ria:Point;door:Point;indoors:boolean;route?:Point[];resident:boolean}
export function action(state:Progress,t:Trip){
  if(t.driving) return
  if(state.stage==='collect'&&distance(t.p,pickup)<=2) return 'Collect coffee beans'
  if(state.stage==='counter'&&t.indoors&&t.route&&distance(t.p,t.route.at(-1)!)<=1.2) return 'Hand over coffee beans'
}

export function advance(s:Progress,t:Trip,event:'frame'|'use'|'job'|'tour'):Progress{
  const change=(stage:Stage,index=0,paid=s.paid)=>({stage,index,paid})
  if(event==='job') return change(s.stage==='free'||s.stage==='walk'?'collect':'free')
  if(event==='tour') return s.stage==='free'?change('walk'):s.stage==='walk'?change('free'):s
  if(event==='use'&&action(s,t)) return s.stage==='collect'?change('drive'):change('free',0,s.paid+1)
  if(event!=='frame') return s
  if(s.stage==='walk'&&!t.driving&&distance(t.p,walk[centre.stops[s.index]!.at]!)<4)
    return s.index+1===centre.stops.length?change('free'):change('walk',s.index+1)
  if(s.stage==='drive'&&t.driving&&distance(t.p,loop[centre.turns[s.index]!]!)<8)
    return s.index+2===centre.turns.length?change('park'):change('drive',s.index+1)
  if(s.stage==='park'&&!t.driving&&distance(t.ria,bay)<8) return change('counter')
  if(s.stage==='counter'&&t.driving) return change('park')
  return s
}

// Project onto a single leg only. The start and finish of the loop coincide.
export function remaining(p:Point,line:Point[]){
  let best=Infinity,at=0
  for(let i=1;i<line.length;i++){
    const a=line[i-1]!,b=line[i]!,x=b.x-a.x,z=b.z-a.z
    const u=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1)))
    const d=distance(p,{x:a.x+x*u,z:a.z+z*u})
    if(d<best){best=d;at=i}
  }
  if(best>8&&at>0) at--
  while(at<line.length-1&&distance(p,line[at]!)<1.6) at++
  return line.slice(at)
}

export type Guide={name:string;hint:string;line:Point[];map:Point[];pin?:Point;venue?:string}
export function guide(s:Progress,t:Trip):Guide|undefined{
  const {stage,index}=s,{p,ria,route}=t
  const leg=(name:string,hint:string,line:Point[],map=line,pin=line.at(-1))=>
    ({name,hint,line:remaining(p,line),map,pin})
  if(stage==='free') return
  if(stage==='walk'){
    const stop=centre.stops[index]!
    return leg(stop.name,'Centre walk · '+(index+1)+' / '+centre.stops.length,
      walk.slice(centre.stops[index-1]?.at??0,stop.at+1),walk)
  }
  if(stage==='collect'){
    if(t.indoors&&route) return leg(centre.pickup.name,'Leave through the café door',
      [...route.slice(1).reverse(),...west.slice(1)])
    const nearest=(path:Point[])=>Math.min(...path.map(q=>distance(p,q)))
    const line=nearest(east)<nearest(west)?east:west
    return leg(centre.pickup.name,t.driving?'Stop and exit to collect':'Pick up the coffee beans',line)
  }
  if((stage==='drive'||stage==='park')&&!t.driving)
    return leg('Red Ria 1.4','Walk to a side door',[t.door],loop,ria)
  if(stage==='drive'){
    const from=centre.turns[index-1]??0,to=centre.turns[index]!
    return leg(centre.pickup.name,'Drive the loop · '+(index+1)+' / '+(centre.turns.length-1),loop.slice(from,to+1),loop)
  }
  if(stage==='park') return leg('Park the Ria',distance(p,bay)<8?'Space to stop · E to exit':'Return to the parking marker',
    loop.slice(centre.turns.at(-2)),loop)
  if(!route){
    if(t.resident) return {venue:centre.destination,name:'Café entrance blocked',hint:'Café entrance blocked · Clear the approach',line:[],map:[]}
    return {...leg('Rua Dom Diogo de Sousa','Walk back to the café',west.slice().reverse()),venue:centre.destination}
  }
  const [,approach,threshold,inside,service]=route
  const line=[...west.slice(1).reverse(),approach!,threshold!,inside!,service!]
  const target=t.indoors?service!:threshold!
  const next=t.indoors?[target]:distance(p,threshold!)<1?[inside!]:
    distance(p,threshold!)<3&&distance(p,approach!)<2?[threshold!,inside!]:remaining(p,line.slice(0,-3))
  const hint=t.indoors?'Take the beans to the counter':
    distance(p,threshold!)<12?'Enter beneath the awning':'Walk back to the café'
  return {venue:centre.destination,name:t.indoors?'Café counter':'Café · Rua Dom Diogo de Sousa',
    hint,line:next,map:line,pin:target}
}
