import {pointTree,propKey} from '../adapters/objects.mjs'
import {world as city} from '../dist/world.js'
import {hash} from '../adapters/math.mjs'

// The source collision pass canonicalises pines to generic trees. Index the
// unshifted placements once, including display corrections on mapped points.
export function pineLocations(world){
  const pines=new Set()
  for(const list of world.points?.cells.values()??[]) for(const p of list)
    if(p.kind===1&&p.display!==false&&pointTree(p)){
      const {x,z}=p.display||p
      pines.add(propKey('tree',x,z))
    }
  for(const list of world.furniture?.cells.values()??[]) for(const p of list)
    if(p.kind==='pine') pines.add(propKey('tree',p.x,p.z))
  return pines
}

// The municipal Guia Verde describes species by avenue and park. These
// assignments infer groups, never individual surveyed specimens. Test the
// full mapped line, including stretches across the adjacent cell.
function alongRoad(x,z,roads,name,radius){
  for(const r of roads){
    if(r.name!==name) continue
    const dx=r.u-r.x,dz=r.v-r.z
    const t=Math.max(0,Math.min(1,((x-r.x)*dx+(z-r.z)*dz)/(dx*dx+dz*dz||1)))
    if((x-r.x-t*dx)**2+(z-r.z-t*dz)**2<radius*radius) return true
  }
  return false
}
export function localSpecies(x,z,roads,mappedPine=false){
  const near=(p,r)=>(x-p.x)**2+(z-p.z)**2<=r*r
  const choose=mix=>mix[(hash(Math.round(x*11),Math.round(z*7))>>>0)%mix.length]
  if(alongRoad(x,z,roads,'Rua Gonçalves Braga',12)) return 'stonePine'
  if(mappedPine) return 'pine'
  if(alongRoad(x,z,roads,'Largo da Senhora-a-Branca',22)||
     alongRoad(x,z,roads,'Praça Mouzinho de Albuquerque',26)) return 'orange'
  if(alongRoad(x,z,roads,'Avenida Central',25)) return 'linden'
  if(x<city.ponte.x&&alongRoad(x,z,roads,'Avenida da Liberdade',19)) return 'elm'
  if(near(city.ponte,48)||near(city.ponteGarden,30)) return 'plane'
  if(near(city.ponteLake,123)) return choose(['horseChestnut','linden','oak','pine','horseChestnut','plane'])
  if(alongRoad(x,z,roads,'Ecovia do Rio Este',15)) return choose(['willow','oak','willow','linden'])
  if(near(city.picoto,265)) return choose(['oak','chestnut','oak','oak','stonePine'])
  if(near(city.bom,335)) return choose(['chestnut','plane','oak','oak','chestnut','pine'])
  if(city.sete.some(p=>near(p,140))) return choose(['oak','stonePine','oak','chestnut','oak','pine'])
}
