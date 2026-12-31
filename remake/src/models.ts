import {world,modelGroups,type LandmarkSite} from './world.js'
import {builders} from '../sites/landmarks.mjs'

// A complex may span many hosts. Bind each model to its own footprint or
// owner cell and keep the map destination independent of those parts.
export const models=modelGroups.flatMap(group=>{
  const sites:LandmarkSite[]=world[group]
  return sites.map(site=>[site,builders[group]] as const)
})
