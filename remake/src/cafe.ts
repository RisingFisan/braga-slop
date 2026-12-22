// Phase 0 test room. All local distances are metres from the door centre,
// across the shopfront to the right (u) and into the building (v).
export const cafeSite=446995813
export const halfWidth=4, depth=7.2, reveal=.2, ceiling=3.14
export const halfDoor=(c:Cafe)=>(c.door??2)/2
export const canopy=1.15
export interface Cafe {x:number;z:number;y:number;cos:number;sin:number;edge:number;door?:number}
export type Block={rings:number[][]}

export function locateCafe(ring:number[],ground:(x:number,z:number)=>number):Cafe {
  const edge=3, i=edge*2
  // The host's south edge runs right to left when viewed from the street.
  const dx=ring[i]!-ring[i+2]!,dz=ring[i+1]!-ring[i+3]!,len=Math.hypot(dx,dz)
  if(!(len>2*halfWidth+.5&&dx>0)) throw Error('Check café frontage against the source footprint')
  const x=(ring[i]!+ring[i+2]!)/2,z=(ring[i+1]!+ring[i+3]!)/2
  return {x,z,y:ground(x,z)+.04,cos:dx/len,sin:dz/len,edge}
}

export function point(c:Cafe,u:number,v:number){
  return {x:c.x+c.cos*u+c.sin*v,z:c.z+c.sin*u-c.cos*v}
}

export function inCafe(c:Cafe,x:number,z:number,margin=0){
  const u=(x-c.x)*c.cos+(z-c.z)*c.sin
  const v=(x-c.x)*c.sin-(z-c.z)*c.cos
  return Math.abs(u)<=halfWidth+margin&&v>=-margin&&v<=depth+margin
}

export function walkingHeight(c:Cafe,x:number,z:number,ground:number){
  if(!inCafe(c,x,z,.35)) return ground
  const v=(x-c.x)*c.sin-(z-c.z)*c.cos
  return ground+(c.y-ground)*Math.min(1,1+v/.35)
}

// Cut a recess into just the pedestrian outline. The two returns behind
// the jambs leave the window bays solid. The car keeps the original polygon.
export function roomShell(c:Cafe,rings:number[][]):Block {
  const jamb=halfDoor(c)
  const shell=rings[0]!.slice(),cut:number[]=[]
  for(const [u,v] of [[jamb,0],[jamb,reveal],[halfWidth,reveal],[halfWidth,depth],
    [-halfWidth,depth],[-halfWidth,reveal],[-jamb,reveal],[-jamb,0]] as const){
    const {x,z}=point(c,u,v)
    cut.push(x,z)
  }
  shell.splice(c.edge*2+2,0,...cut)
  return {rings:[shell,...rings.slice(1)]}
}
