import {cell} from './cells.js'
import {furniture} from './scenery.js'
import type {Overrides,Placement} from './authoring.js'

export type Placed={edit:Placement;mesh:ReturnType<typeof furniture>}

// Drafts and reviewed records can both be present in several cells. Keep
// one baked copy per stable ID and retire it with its centre cell.
export function placements(grid:number[],resident:ReadonlyMap<string,unknown>,edits:Overrides,previous:Map<string,Placed>){
  const next=new Map<string,Placed>()
  for(const [id,edit] of edits){
    if(edit.kind!=='prop'||!resident.has(cell(edit.x,edit.z).join(','))) continue
    const old=previous.get(id),p=old?.edit
    const {x,z,model,heading}=edit
    if(old&&p&&p.x===x&&p.z===z&&p.model===model&&p.heading===heading) next.set(id,old)
    else next.set(id,{edit,mesh:furniture(grid,[{kind:model,x,z,a:heading*Math.PI/180,scale:1}])})
  }
  return next
}
