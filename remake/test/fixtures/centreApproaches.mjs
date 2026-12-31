// Phase 3 historic centre corridor: Arco da Porta Nova via Rua Dom Diogo de
// Sousa, Sé, Praça da República and Avenida Central to BragaShopping.
// Anchors are verified against the original 54735f4 records and the manifest
// (see streets/phase3-centre.md for the audit trail). All dimensions are
// metres in the snapshot frame (X east, Z south, Y up). Site-frame
// coordinates use each landmark's manifest record.
import {world} from '../../dist/world.js'
import {mallPlanFrame} from '../../sites/bragaNorthExit.mjs'

const commercial=id=>world.commercial.find(s=>s.id===id)

export const siteFrame=record=>mallPlanFrame(record)

// Tested walkable anchor points for the Phase 3 historic centre route.
// Ground-level anchors use each site's manifest frame. Sources verified
// against 54735f4 and the remake manifest:
//  - Arco da Porta Nova: manifest portaNova record matches
//    54735f4:src/landmarks/landmarks.js portaNova(b,w) placement
//    (x=-360.94, z=-26.82, angle=1.526 rad). The passage runs along the
//    site-frame u axis through the arch.
//  - Sé (Cathedral): manifest cathedral record matches
//    54735f4:src/landmarks/landmarks.js cathedral(b,w) placement
//    (x=-201.164, z=10.677, angle=1.366 rad). The west front faces +Z.
//  - Praça da República fountain: manifest republica record and
//    shared/world/sites/republica.js fountain export
//    (x=159.36, z=-154.94, inner=9.23, outer=9.59).
//  - Arcada: manifest arcada record matches
//    54735f4:src/landmarks/squares.js arcade(b,w) placement
//    (x=126.27, z=-165.35, angle=-2.172 rad).
//  - BragaShopping: manifest commercial record matches
//    54735f4:src/landmarks/central.js shopping(b,w) placement
//    (x=234.65, z=-206.45, angle=-0.0774 rad). The Avenida Central
//    entrance is on building 121590171 edge 23.
export const centreAnchors=Object.freeze([
  Object.freeze({
    id:'porta-nova',name:'Arco da Porta Nova (west approach)',
    frame:'site',record:world.portaNova,u:0,v:6,halfWidth:2.1,
    approach:[0,-1],source:'54735f4:src/landmarks/landmarks.js portaNova(b,w) + manifest portaNova',
    roads:[21005,21004,6693],inferred:false
  }),
  Object.freeze({
    id:'porta-nova-east',name:'Arco da Porta Nova (east approach)',
    frame:'site',record:world.portaNova,u:0,v:-6,halfWidth:2.1,
    approach:[0,1],source:'54735f4:src/landmarks/landmarks.js portaNova(b,w) + manifest portaNova',
    roads:[6693,17691,17690],inferred:false
  }),
  Object.freeze({
    id:'se-west-front',name:'Sé west front (Rua Dom Paio Mendes)',
    frame:'site',record:world.cathedral,u:0,v:8,halfWidth:3.3,
    approach:[0,-1],source:'54735f4:src/landmarks/landmarks.js cathedral(b,w) + manifest cathedral',
    roads:[1448,16607],inferred:false
  }),
  Object.freeze({
    id:'republica-fountain',name:'Praça da República fountain (north rim)',
    frame:'site',record:world.republica,u:0,v:12,halfWidth:9.59,
    approach:[0,-1],source:'manifest republica + shared/world/sites/republica.js fountain',
    roads:[15189,15191],inferred:false
  }),
  Object.freeze({
    id:'arcada-gallery',name:'Arcada gallery (square face)',
    frame:'site',record:world.arcada,u:0,v:4,halfWidth:1.8,
    approach:[0,-1],source:'54735f4:src/landmarks/squares.js arcade(b,w) + manifest arcada',
    roads:[15191,15189,4678],inferred:false
  }),
  Object.freeze({
    id:'bragashopping-avenida',name:'BragaShopping Avenida Central entrance',
    frame:'site',record:commercial('bragashopping'),u:0,v:6,halfWidth:5.2,
    approach:[0,-1],source:'54735f4:src/landmarks/central.js shopping(b,w) edge 23 + manifest commercial',
    roads:[],inferred:false
  })
])

// Resolve an anchor to world coordinates and approach vector.
export function anchorWorld(anchor){
  const f=siteFrame(anchor.record)
  const [x,z]=f.at(anchor.u,anchor.v)
  const [ax,az]=f.at(anchor.u+anchor.approach[0],anchor.v+anchor.approach[1])
  const dx=ax-x,dz=az-z,len=Math.hypot(dx,dz)||1
  return {x,z,dx:dx/len,dz:dz/len,frame:f}
}

// Audit the road identities separately from the live itineraries.
export const centreRoadIds=[21005,21004,6693,17691,17690,9974,9975,16607,1448,
  15189,15191,4678,15190,8772,8774,8785,9691,8790]
