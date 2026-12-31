import {furniture} from './scenery.js'
import type {HeightGrid} from './terrain.js'
import {propCells,type Overrides,type Placement} from './authoring.js'

export type Placed={edit:Placement;mesh:ReturnType<typeof furniture>}

// Drafts and reviewed records can both be present in several cells. Keep
// one baked copy per stable ID and retire it with its centre cell. Garden
// props with a footprint (walls, gates, pools, sheds) instead stay resident
// while ANY cell their exact footprint touches is resident (propCells, shared
// with the compiler distributor), so a long wall never pops out at a cell seam
// or vanishes while still in view; it retires only when every touched cell has
// been evicted. Legacy furniture keeps the exact centre-cell behaviour.
export function placements(grid:HeightGrid,resident:ReadonlyMap<string,unknown>,edits:Overrides,previous:Map<string,Placed>){
  const next=new Map<string,Placed>()
  for(const [id,edit] of edits){
    if(edit.kind!=='prop') continue
    const live=propCells(edit).some(key=>resident.has(key))
    if(!live) continue
    const old=previous.get(id),p=old?.edit
    if(old&&p&&samePlacement(p,edit)) next.set(id,old)
    else next.set(id,{edit,mesh:furniture(grid,[toProp(edit)])})
  }
  return next
}

function samePlacement(a:Placement,b:Placement){
  return a.model===b.model&&a.x===b.x&&a.z===b.z&&a.heading===b.heading&&
    a.length===b.length&&a.height===b.height&&a.depth===b.depth&&
    a.variant===b.variant&&a.tint===b.tint&&a.scale===b.scale&&a.index===b.index
}

function toProp(edit:Placement){
  const {model,x,z,heading,length,height,depth,variant,tint,scale,index}=edit
  return {kind:model,x,z,a:heading*Math.PI/180,scale:scale??1,
    ...length!==undefined&&{length},...height!==undefined&&{height},
    ...depth!==undefined&&{depth},...variant!==undefined&&{variant},...tint!==undefined&&{tint},
    ...index!==undefined&&{index}}
}
