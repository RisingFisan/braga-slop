import {dSegment2,mix,smoothstep} from '../adapters/math.mjs'
import {columns,grade,north,step,west} from '../dist/terrain.js'

// Inferred extension of the concourse over the dip at the north entrance.
// The narrow eastern blend stops short of the buffer that sets the rail datum.
export function fitStation(station,reference,patch,level){
  const hall=station.exteriors.find(site=>site.building===570465035)
  const old=station.exteriors.find(site=>site.building===267328255)
  const c=Math.cos(old.angle),s=Math.sin(old.angle),concourse=grade(reference,hall.x,hall.z)
  level(hall,16,18)
  // Carry the footway past the last exposed tread at the car park turn.
  patch(old.x-40,old.z-40,old.x+40,old.z+40,12,(x,z)=>{
    const u=(x-old.x)*c+(z-old.z)*s,v=(z-old.z)*c-(x-old.x)*s
    return Math.max(-37-u,u+26,v-10,3*(-4-v))
  },()=>concourse)
}

// The footway behind the buffers shares grid triangles with all six ends.
// Fit these before compileRailway protects the vertices touching paths.
export function fitBuffers({trackRuns},grid){
  const level=grade(grid,...trackRuns[0][0]),pad=1.86+step*Math.SQRT2
  const ends=trackRuns.map(([[x,z],[u,v]])=>[x,z,u,v])
  const xs=ends.flatMap(([x,,u])=>[x,u]),zs=ends.flatMap(([,z,,v])=>[z,v]),reach=pad+step
  for(let i=Math.ceil((Math.min(...xs)-reach-west)/step);i<=(Math.max(...xs)+reach-west)/step;i++)
    for(let j=Math.ceil((Math.min(...zs)-reach-north)/step);j<=(Math.max(...zs)+reach-north)/step;j++){
      const a=west+i*step,b=north+j*step,k=i+j*columns
      const d=Math.sqrt(Math.min(...ends.map(line=>dSegment2(a,b,...line))))
      if(d<reach) grid[k]=mix(level,grid[k],smoothstep(pad,reach,d))
    }
}
