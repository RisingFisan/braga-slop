type Site = {x:number; z:number; angle:number}
type Exterior = {
  positions:number[]
  colors:number[]
  indices:number[]
  blocks:{rings:number[][]}[]
}

export function municipal(site:Site,y:number):Exterior
export function municipalFountain(site:Site,y:number):Exterior
