// Fictional district schedule. Absolute game seconds keep midnight unambiguous.
const hour=3600,day=24*hour,opening=8*hour,closing=18*hour
export const startTime=9*hour
const pad=(n:number)=>String(n).padStart(2,'0')
export function schedule(seconds:number){
  const time=seconds%day
  const open=time>=opening&&time<closing
  const next=open?closing:time<opening?opening:day+opening
  const boundary=open?'18:00':'08:00'
  const date='Day '+(Math.floor(seconds/day)+1)
  const digital=pad(Math.floor(time/hour))+':'+pad(Math.floor(time/60)%60)
  return {
    open,untilChange:next-time,boundary,
    date,digital,label:date+' · '+digital,
    status:open?'Café open until 18:00':'Café closed · Opens at 08:00'
  }
}

export class DistrictClock {
  private fraction=0
  constructor(public seconds=startTime){}
  get current(){return schedule(this.seconds)}
  // One fixed game second per 50 ms of play. Waiting uses the same timeline.
  tick(milliseconds:number){
    this.fraction+=milliseconds
    const ticks=Math.floor((this.fraction+1e-8)/50)
    this.fraction-=ticks*50
    this.seconds+=ticks
  }
  wait(until:'hour'|'change'){
    this.seconds+=until==='hour'?hour:this.current.untilChange
    this.fraction=0
  }
}
