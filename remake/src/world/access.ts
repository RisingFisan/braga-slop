import type {Road} from '../terrain.js'

export const WALK=1,DRIVE=2,REVERSE=4
// Same access and direction flags used by local traffic. A public street
// can be walked even when the import lacks explicit pavement offsets.
export function streetAccess(r:Road){
  const a=r.activity
  if(!a||a.flags&(4|32)||a.info&128) return 0
  const foot=r.kind>0&&r.kind!==7&&r.kind<=9&&!(a.info&32)
  const car=r.kind<=4&&r.width-Math.abs(r.edge??0)-Math.abs(r.edge2??0)>=2.95&&!(a.info&16)
  return (foot?WALK:0)|(car?DRIVE|(a.flags&9?0:REVERSE):0)
}

export function roadAccess(r:Road){
  return r.replaced?0:streetAccess(r)
}
