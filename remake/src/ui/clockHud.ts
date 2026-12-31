import {ui} from '../menu.js'
import type {Point} from '../lanes.js'
import type {journey} from '../journey.js'

export function clockHud(job:ReturnType<typeof journey>){
  const timeLabel=ui('#clock time'),dayLabel=ui('#day'),balance=ui('#balance'),cafeStatus=ui('#cafeStatus')
  let shownMinute=-1,shownBalance=-1
  let nearCafe=false,cafeUntil=0
  function showCafeHours(){cafeUntil=performance.now()+4000}
  function showClock(player:Point,onFoot:boolean,door?:Point){
    const minute=Math.floor(job.clock.seconds/60)
    if(minute!==shownMinute){
      const {date,digital,status}=job.clock.current
      dayLabel.textContent=date
      timeLabel.textContent=digital
      if(shownMinute!==-1&&cafeStatus.textContent!==status) showCafeHours()
      cafeStatus.textContent=status
      shownMinute=minute
    }
    const nearby=!!door&&onFoot&&Math.hypot(player.x-door.x,player.z-door.z)<12
    if(nearby&&!nearCafe) showCafeHours()
    nearCafe=nearby
    cafeStatus.hidden=performance.now()>=cafeUntil
    if(shownBalance!==job.balance){
      shownBalance=job.balance
      balance.textContent='€'+shownBalance
    }
  }
  function showHours(){
    const {label,status,open,boundary}=job.clock.current
    ui('#hours b').textContent=label
    ui('#hours span').textContent=status
    ui('#hours p').textContent=job.delivering?'Order accepted · Finish even after closing':
      open?'J · Café delivery available on foot':'No new orders until 08:00'
    ui('#waitChange').textContent='Wait until '+boundary
  }
  return {showClock,showCafeHours,showHours,hideHours(){cafeUntil=0}}
}
