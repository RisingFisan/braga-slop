import {world} from './world.js'
import {frontage,stairHeight,type EntranceOptions} from './shopfront.js'
// Local distances are metres from the shopfront midpoint,
// across the shopfront to the right (u) and into the building (v).
export const {building:cafeSite,halfWidth,depth,reveal,ceiling,canopy}=world.cafe
type Site=typeof world.venues[number]
export interface Venue extends EntranceOptions,Site {x:number;z:number;y:number;cos:number;sin:number;edge:number}
export type Block={rings:number[][]}

export function locateCafe(ring:number[],ground:(x:number,z:number)=>number){
  return locateVenue(world.cafe,ring,ground)
}

// Match the reviewed directed edge even when a new import starts the ring
// at a different vertex. A changed frontage needs review before baking.
export function frontageEdge(site:Site,ring:number[]){
  const matches:number[]=[]
  for(let i=0;i<ring.length;i+=2)
    if(site.front.every((n,j)=>ring[(i+j)%ring.length]===n)) matches.push(i/2)
  if(matches.length!==1) throw Error('Review changed frontage for '+site.name)
  return matches[0]!
}

export function locateVenue(site:Site,ring:number[],ground:(x:number,z:number)=>number):Venue {
  const {edge,halfWidth}=site,i=edge*2,j=(i+2)%ring.length
  // Source exteriors traverse the frontage from right to left.
  const dx=ring[i]!-ring[j]!,dz=ring[i+1]!-ring[j+1]!,len=Math.hypot(dx,dz)
  if(!(len>2*halfWidth+.5)) throw Error('Check frontage for '+site.name)
  const x=(ring[i]!+ring[j]!)/2,z=(ring[i+1]!+ring[j+1]!)/2
  return {...site,x,z,y:ground(x,z)+.04,cos:dx/len,sin:dz/len}
}

export function point(c:Venue,u:number,v:number){
  return {x:c.x+c.cos*u+c.sin*v,z:c.z+c.sin*u-c.cos*v}
}

export function access(c:Venue){
  const u=c.offset??0
  return {approach:point(c,u,-2.4),threshold:point(c,u,0),inside:point(c,u,1),
    service:point(c,0,c.service)}
}

export function inVenue(c:Venue,x:number,z:number,margin=0){
  const u=(x-c.x)*c.cos+(z-c.z)*c.sin
  const v=(x-c.x)*c.sin-(z-c.z)*c.cos
  return Math.abs(u)<=c.halfWidth+margin&&v>=-margin&&v<=c.depth+margin
}

export function walkingHeight(c:Venue,x:number,z:number,ground:number){
  const v=(x-c.x)*c.sin-(z-c.z)*c.cos
  if(c.steps&&v<0){
    const u=(x-c.x)*c.cos+(z-c.z)*c.sin
    return stairHeight(c,u,v,ground)
  }
  if(!inVenue(c,x,z,.35)) return ground
  return ground+(c.y-ground)*Math.min(1,1+v/.35)
}

// Cut a recess into just the pedestrian outline. The two returns behind
// the jambs leave the window bays solid. The car keeps the original polygon.
export function roomShell(c:Venue,rings:number[][]):Block {
  const {halfWidth,depth}=c
  const {left,right}=frontage(c,halfWidth)
  const shell=rings[0]!.slice(),cut:number[]=[]
  for(const [u,v] of [[right,0],[right,reveal],[halfWidth,reveal],[halfWidth,depth],
    [-halfWidth,depth],[-halfWidth,reveal],[left,reveal],[left,0]] as const){
    const {x,z}=point(c,u,v)
    cut.push(x,z)
  }
  shell.splice(c.edge*2+2,0,...cut)
  return {rings:[shell,...rings.slice(1)]}
}
