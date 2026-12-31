// Phase 3 corridor improvements: city centre to Braga Parque, Minho Center
// and Nova Arcada. Entrance anchors are verified against the original
// records at 54735f4 (see streets/phase3-malls.md for the audit trail).
// All dimensions are metres in the snapshot frame (X east, Z south, Y up).
// Site-frame coordinates use each mall's manifest commercial record;
// plan-frame coordinates add the manifest malls origin offset and rotation.
import {world} from '../../dist/world.js'
import {mallPlanFrame} from '../../sites/bragaNorthExit.mjs'

const site=id=>world.commercial.find(s=>s.id===id)
const plan=id=>world.malls.find(p=>p.id===id)

export const mallFrame=id=>mallPlanFrame(site(id),plan(id))
export const siteFrame=id=>mallPlanFrame(site(id))

// Tested walkable entrance anchor points for the three Phase 3 malls.
// Ground-level anchors use the site frame (matching the existing
// malls.test.mjs entry checks and the commercial.mjs exterior door
// placement). The Braga Parque north exit uses the plan frame (matching
// bragaNorthExit.mjs and the original perimeter() edge 18 record).
// Sources verified against 54735f4:
//  - Braga Parque main portal: src/world/sites/bragaParque.js perimeter()
//    edge 0 cuts z-11.7..z+11.7 at u=0; the remake recesses the door line
//    5.6 m into the site frame (commercial.mjs bragaparque() inset).
//  - Braga Parque north exit: src/world/sites/bragaParque.js perimeter()
//    edge 18 cuts u=59..65; parqueMove() switches level at |u-62|<3.05.
//  - Minho Center entries: src/world/sites/minhocenter.js
//    entries=[[0,0,1],[117.46,1.254,-1]].
//  - Nova Arcada main entrance: src/landmarks/nova.js entrance() broad
//    shallow flights; src/world/sites/nova.js podium edge 5 opening. The
//    manifest commercial record places the site origin at the doorway.
export const entranceAnchors=Object.freeze([
  Object.freeze({
    mall:'bragaparque',name:'Braga Parque main (west) portal',
    frame:'site',u:0,v:-5.6,level:0,halfWidth:3.8,
    approach:[0,1],source:'54735f4:src/world/sites/bragaParque.js perimeter() edge 0',
    roads:[15706,8235,8240],inferred:false
  }),
  Object.freeze({
    mall:'bragaparque',name:'Braga Parque north exit (upper)',
    frame:'plan',u:62,v:-197.3,level:1,halfWidth:3,
    approach:[0,-1],source:'54735f4:src/world/sites/bragaParque.js perimeter() edge 18 + parqueMove()',
    roads:[450,14639,14642],inferred:false
  }),
  Object.freeze({
    mall:'minho',name:'Minho Center north entrance',
    frame:'site',u:0,v:0,level:0,halfWidth:3,
    approach:[0,1],source:'54735f4:src/world/sites/minhocenter.js entries[0]',
    roads:[16839,13532,13533,2630],inferred:false
  }),
  Object.freeze({
    mall:'minho',name:'Minho Center south entrance',
    frame:'site',u:117.46,v:1.254,level:0,halfWidth:3,
    approach:[0,1],source:'54735f4:src/world/sites/minhocenter.js entries[1]',
    roads:[13527,2631,17696,17697],inferred:false
  }),
  Object.freeze({
    mall:'nova',name:'Nova Arcada main entrance',
    frame:'site',u:0,v:0,level:0,halfWidth:2.35,
    approach:[0,1],source:'54735f4:src/landmarks/nova.js entrance() + src/world/sites/nova.js edge 5',
    roads:[7606,11803,11804],inferred:false
  })
])

// Resolve an anchor to world coordinates and approach vector.
// levelY is the gallery floor height at the anchor's level.
export function anchorWorld(anchor){
  const f=anchor.frame==='plan'?mallFrame(anchor.mall):siteFrame(anchor.mall)
  const [x,z]=f.at(anchor.u,anchor.v)
  const [ax,az]=f.at(anchor.u+anchor.approach[0],anchor.v+anchor.approach[1])
  const dx=ax-x,dz=az-z,len=Math.hypot(dx,dz)||1
  const p=plan(anchor.mall)
  return {x,z,dx:dx/len,dz:dz/len,frame:f,
    levelY:p.sill+p.rise*anchor.level}
}

// Corridor approach paths from the public street network to each anchor.
// Points are [x,z] world metres, ordered street-first. The final point is
// near the anchor threshold. Intermediate points follow mapped footways
// and crossings; inferred segments are labelled in streets/phase3-malls.md.
// Road IDs list the packed snapshot ways each corridor touches.
export const corridorApproaches=Object.freeze({
  'bragaparque-main':Object.freeze({
    mall:'bragaparque',anchor:'Braga Parque main (west) portal',
    roads:[15706,8235,8240,15707,8239],
    // From Avenida Padre Júlio Fragata east along the forecourt to the
    // west portal. The walk preset ends at 1513.28,-803.235; the portal
    // threshold is at world 1524.34,-804.17 (site-frame 0,-5.6).
    points:Object.freeze([
      [1488.8,-757.0],[1484.4,-838.1],[1493.0,-820.0],[1505.0,-808.0],[1513.28,-803.235],[1524.34,-804.17]
    ]),
    crossings:Object.freeze([]),
    inferred:'Forecourt diagonal from 1493,-820 to the portal is inferred from the site grade; no dated street-level reference covers it.'
  }),
  'bragaparque-north':Object.freeze({
    mall:'bragaparque',anchor:'Braga Parque north exit (upper)',
    roads:[450,14639,14642,14640,15708],
    // From Rua Padre Roberto Maciel north via footways 14642/14639 to the
    // upper landing at world 1563.88,-1005.53 (plan-frame 62,-197.3).
    // The exterior landing grade is fitted by applyNorthExitGrade().
    points:Object.freeze([
      [1562.0,-1017.2],[1562.4,-1008.1],[1563.88,-1005.53]
    ]),
    crossings:Object.freeze([
      {road:450,at:[1562.0,-1017.2],kind:'street-edge'}
    ]),
    inferred:'Upper landing approach beyond plan-frame v=-190 uses the fitted northExit grade; exterior stair geometry is inferred.'
  }),
  'minho-north':Object.freeze({
    mall:'minho',anchor:'Minho Center north entrance',
    roads:[16839,13532,13533,2630,7036,13529,7028,2633,207,15807],
    // From Avenida Robert Smith across the roundabout island to the north
    // entrance at world 1972.20,960.20 (site-frame 0,0). Crosses 16839 at
    // the zebra, then roundabout links 13532/13533 via the mapped refuge.
    points:Object.freeze([
      [1993.3,896.9],[1976.5,898.8],[1958.1,898.2],[1953.9,895.1],[1949.0,910.0],[1954.59,926.405],[1957.211,944.213],[1962.307,961.657],[1972.20,960.20]
    ]),
    crossings:Object.freeze([
      {road:16839,at:[1976.5,898.8],kind:'zebra'},
      {road:13532,at:[1958.1,898.2],kind:'roundabout-edge'},
      {road:13533,at:[1940.4,918.4],kind:'roundabout-edge'}
    ]),
    inferred:'Roundabout island crossing between 13532 and 13533 follows the manifest refuge and verge paving; signal timing not modelled.'
  }),
  'minho-south':Object.freeze({
    mall:'minho',anchor:'Minho Center south entrance',
    roads:[13527,2631,13526,4287,17696,17697],
    // From the garage verge along 13526/4287 to the P-1 entry 13527, then
    // up the exterior stair 17696/17697 to the south entrance terrace at
    // world 1988.07,1076.59 (site-frame 117.46,1.254).
    points:Object.freeze([
      [1932.8,927.5],[1940.4,918.4],[1940.2,934.0],[1950.1,940.4],[1953.9,927.2],[1957.0,940.7],[1956.8,969.9],[1988.07,1076.59]
    ]),
    crossings:Object.freeze([
      {road:13527,at:[1940.2,934.0],kind:'garage-entry'},
      {road:17696,at:[1953.9,927.2],kind:'stair-foot'}
    ]),
    inferred:'Exterior stair 17696/17697 tread geometry is inferred from the original walks[] banks; the P-1 portal widths are stylised.'
  }),
  'nova-main':Object.freeze({
    mall:'nova',anchor:'Nova Arcada main entrance',
    roads:[7606,11803,11804,11805,7603,7604],
    // From the ring road around the Nova Arcada podium to the main
    // entrance at world -429.25,-3202.65 (site-frame 0,0). Footways
    // 11803-11805 climb the west side; the walk preset ends at
    // -434.634,-3211.077.
    points:Object.freeze([
      [-434.1,-3225.7],[-444.7,-3240.8],[-454.2,-3229.3],[-458.9,-3236.6],[-434.634,-3211.077],[-429.25,-3202.65]
    ]),
    crossings:Object.freeze([
      {road:7606,at:[-444.7,-3240.8],kind:'service-road'}
    ]),
    inferred:'Final diagonal from the footway to the entrance steps crosses the apron; the original entrance() steps are fitted to the remake terrain.'
  })
})

// All road IDs touched by any Phase 3 corridor, for ledger cross-reference.
export function corridorRoadIds(){
  const ids=new Set()
  for(const c of Object.values(corridorApproaches)) for(const id of c.roads) ids.add(id)
  return [...ids].sort((a,b)=>a-b)
}
