import {bakeStore,units} from '../malls.js'
import {bake,type Building,type Packet} from '../buildings.js'
import {carriageway,facade,identity,type Overrides} from '../authoring.js'
import {bakeHouse,houseEditFor,houseSource} from '../houseKit.js'
import type {HeightGrid,Road} from '../terrain.js'
import type {Tile} from '../worker.js'

import {kerbLayout,segmentKey,type Kerb} from '../kerbs.js'
const sameFacade=(a:Building,b:Building)=>
  a.house===b.house&&a.tint===b.tint&&a.finish===b.finish&&a.height===b.height&&a.floors===b.floors&&
  a.balconyStorey===b.balconyStorey&&a.trimTint===b.trimTint&&a.ironTint===b.ironTint&&
  JSON.stringify(a.frontage)===JSON.stringify(b.frontage)&&
  JSON.stringify(a.secondFront)===JSON.stringify(b.secondFront)&&
  a.roofFinish===b.roofFinish&&a.balconies===b.balconies&&
  a.venue?.door===b.venue?.door&&a.venue?.offset===b.venue?.offset&&a.venue?.steps===b.venue?.steps

// Keep the worker's immutable source packets for undo. A shared record has
// one preview, even if several resident tiles own the same source segment.
export function project(tiles:Tile[],edits:Overrides,previous:Map<number,Packet>,grid?:HeightGrid){
  const active=new Map<number,Packet>()
  for(const {packets} of tiles) for(const base of packets){
    if(active.has(base.row)) continue
    const orig=base.original??base.source
    // House records win over facade records on the same source, for reviewed
    // and draft edits alike; landmarks, venues and stores never take this path.
    const house=edits.size?houseEditFor(orig,key=>edits.get(key)):undefined
    if(house){
      const derived=houseSource(orig,house),last=previous.get(base.row)
      active.set(base.row,last&&sameFacade(last.source,derived)?last:bakeHouse(orig,house,grid))
      continue
    }
    const edit=edits.size&&edits.get(identity(orig))
    if(!edit){
      if(!base.original){active.set(base.row,base);continue}
      const last=previous.get(base.row)
      active.set(base.row,last&&sameFacade(last.source,orig)?last:bake(orig,grid))
      continue
    }
    if(edit.kind==='store'){
      const unit=units.get(orig.store!)!,last=previous.get(base.row)
      active.set(base.row,last&&JSON.stringify(last.tenant)===JSON.stringify(edit.tenant)?last:
        bakeStore(unit,orig.base,edit.tenant))
      continue
    }
    const source=facade(orig,edit),last=previous.get(base.row)
    active.set(base.row,sameFacade(base.source,source)?base:last&&sameFacade(last.source,source)?last:bake(source,grid))
  }
  const profiles=new Map<Tile,Road[]>()
  const streets=edits.size?tiles.map(tile=>{
    const roads=tile.roads.map(r=>carriageway(r,edits.get(identity(r))))
    if(roads.some(r=>r.pavement)) profiles.set(tile,roads)
    return {roads}
  }):tiles
  const kerbs=edits.size?kerbLayout(streets.flatMap(t=>t.roads),edits):new Map<string,Kerb>()
  const network=kerbs.size?streets.map(tile=>({
    roads:tile.roads.map(road=>kerbs.get(segmentKey(road))?.road??road)
  })):streets
  return {active,kerbs,network,profiles}
}
