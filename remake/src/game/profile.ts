import {world} from '../world.js'
import type {Point} from '../lanes.js'
import {inside} from '../district.js'
import {startTime} from '../clock.js'
import type {Progress} from '../delivery.js'

const centre=world.centre
export const profileKey='braga.remake.centre.v1'
// One monotonic sequence per payer. cafe/1 through cafe/N are settled,
// so the ledger stays bounded even on a long-running profile.
export type Ledger={balance:number;settled:{cafe:number}}
export const emptyLedger=():Ledger=>({balance:0,settled:{cafe:0}})
export function payCafe(ledger:Ledger,sequence:number,amount:number):Ledger{
  if(sequence<=ledger.settled.cafe) return ledger
  if(sequence!==ledger.settled.cafe+1||!Number.isSafeInteger(amount)||amount<0||
    !Number.isSafeInteger(ledger.balance+amount)) throw Error('Invalid café transaction')
  return {balance:ledger.balance+amount,settled:{...ledger.settled,cafe:sequence}}
}
export type Pose=Point&{a:number;lower:boolean;surface?:number}
export type Profile={version:3;ledger:Ledger;seconds:number;progress:Progress;driving:boolean;player:Pose;ria:Pose}

export function decodeProfile(raw:string):Profile{
  const rawData=JSON.parse(raw)
  const legacy=rawData.version===1||rawData.version===2
  const data:Profile=legacy?{...rawData,version:3,
    seconds:rawData.version===1?startTime:rawData.seconds,
    ledger:{balance:rawData.progress.paid*12,settled:{cafe:rawData.progress.paid}}}:rawData
  const {stage,index,paid}=data.progress
  const limits={free:1,walk:centre.stops.length,collect:1,drive:centre.turns.length-1,park:1,counter:1}
  if(data.version!==3||!Number.isSafeInteger(data.ledger.balance)||data.ledger.balance<0||data.ledger.settled.cafe!==paid||!Number.isSafeInteger(data.seconds)||data.seconds<0||data.seconds>1e12||
    typeof stage!=='string'||!Object.hasOwn(limits,stage)||!Number.isInteger(index)||index<0||index>=limits[stage]||
    !Number.isSafeInteger(paid)||paid<0||typeof data.driving!=='boolean'||
    [data.player,data.ria].some(p=>![p.x,p.z,p.a].every(Number.isFinite)||!inside(p.x,p.z)||typeof p.lower!=='boolean'||
      p.surface!==undefined&&!Number.isFinite(p.surface)))
    throw Error('Invalid centre profile')
  return data
}
