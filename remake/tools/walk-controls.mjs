import {profileKey} from '../dist/delivery.js'

// Only steer via the same drag and key events as the player.
export const walkPoints=async (page,points)=>page.evaluate(async ({points,profileKey})=>{
  const canvas=document.querySelector('body>canvas')
  const frame=()=>new Promise(r=>requestAnimationFrame(r))
  let heading=window.testHeading??JSON.parse(localStorage.getItem(profileKey)).player.a
  const down=(code,held)=>window.dispatchEvent(new KeyboardEvent(held?'keydown':'keyup',{code}))
  down('ShiftLeft',true)
  for(const [x,z] of points){
    let last=Infinity,stall=0,detour=0,side=1
    const start=performance.now()
    while(true){
      const p=window.stats,d=Math.hypot(x-p.x,z-p.z)
      if(d<.28) break
      if(d>=last-.001) stall++
      else stall=0
      if(performance.now()-start>45000) throw Error('Stopped walking at '+JSON.stringify(p)+' toward '+[x,z])
      // Step around a pedestrian facing us on the same walking line.
      if(stall>35&&window.activity.agents.some(a=>a.foot&&Math.hypot(a.x-p.x,a.z-p.z)<1)){
        side=-side
        detour=performance.now()+240
        stall=0
      }
      last=d
      const a=Math.atan2(x-p.x,p.z-z)+(performance.now()<detour?side*1.5:0)
      const change=Math.round((a-heading)/.004)
      canvas.dispatchEvent(new PointerEvent('pointermove',{buttons:1,movementX:change}))
      heading+=change*.004
      down('KeyW',true)
      await frame()
    }
  }
  down('KeyW',false)
  down('ShiftLeft',false)
  window.testHeading=heading
  await frame()
},{points,profileKey})
