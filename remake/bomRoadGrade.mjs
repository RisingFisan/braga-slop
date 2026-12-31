import {INCLINE} from '../src/world/sites/incline.js'
import {grade} from './dist/terrain.js'
import {world as city} from './dist/world.js'
import {fitStrip,sourcePath} from './streetGrade.mjs'

// DGT MDT, metres along the mapped road and height above the district datum.
// Interpolate through the two overpasses (the MDT catches the upper decks).
// Only replace legacy sanctuary pins inside these strips. No fade into the
// masonry or track formation. joinGrades handles the free shoulders.
export function fitBomRoads(world,reference,ground,fixed){
  const pins=new Uint8Array(fixed.length)
  function path(kind,from,to){
    return sourcePath(world,{kind,from,to,profile:[[0,0]]}).p
  }
  const fork=[3828.1,-490.9],rail=[3858.5,-554.2],bend=[3873.3,-662.3]
  const road=[...path(1,fork,rail),...path(1,rail,bend).slice(2)]
  // Dip under the stair vault to leave all four painted pier panels clear.
  fitStrip(road,6.8,[[0,166.7],[15,166.32],[40,168.21],[72,169.65],
    [119,171.6],[150,173.4],[180,grade(reference,...bend)]],ground,pins,4.25,0)

  // The parallel approaches share triangles for the first 54 m of the
  // switchback. Infer a common bench there, then restore the full shoulder
  // and follow the measured climb, crest and descent.
  const switchback=path(2,fork,[3662.2,283])
  const climb=[[0,166.7],[7,166.85],[24,167.35],[40,167.55],
    [54,168.25],[96,174.2],[138,179.75],[180,185.2],[240,193.3],[282,198.8],
    [292,199.55],[299,199.15],[336,194.4],[359,192.5],[380,191.9]]
  fitStrip(path(1,[3681.1,-188.8],fork),6.8,[[562,156.1],[630,160.2],[679,166.4],
    [692,167.8],[703,167.55],[718,167.1],[742,166.7]],ground,pins,1.35,0)
  fitStrip(switchback,5.6,climb,ground,pins,1.3,0)
  fitStrip(switchback,5.6,climb.slice(4),ground,pins,4.25,0)

  // The model keeps 116 m of lift. Its lower apron lies 5.7 m below
  // surveyed ground. Infer a continuous tie into each adjoining road.
  const station=[3672.9,-519.2],north=[3685.2,-537.1],south=[3656.9,-483.4],end=[3642.1,-466.6]
  const base=INCLINE.base
  fitStrip([...path(5,station,north),...path(5,north,[3721.8,-582.8]).slice(2)],
    3.8,[[0,base],[11,base],[16,98.25],[82,108.65]],ground,pins,4.25,0)
  fitStrip([...path(4,station,south),...path(4,south,end).slice(2)],
    4.4,[[0,base],[9,base],[34,100.95],[40,101.2],[61.7,99.8]],ground,pins,3.6,0)
  fitStrip(path(8,station,end),1.5,[[0,base],[9,base],[36,101.25],
    [44,101.35],[69,99.8]],ground,pins,4.25,0)

  // Keep the two modelled building pads and interpolate the access ramp.
  const access=path(4,[3934.9,-409.5],[3987.2,-548])
  const lower=city.bom.terraces.find(t=>t.hosts.includes(274874721)).level,upper=city.bom.court.upper
  fitStrip(access,4.4,[[0,lower],[29,lower],[60,upper],[114,upper]],ground,pins,4.25,0)
  for(let k=0;k<pins.length;k++) if(pins[k]) fixed[k]=1
}
