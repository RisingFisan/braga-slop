import assert from 'node:assert/strict'
import {launchBrowser} from '../../tools/browser.mjs'
import {walkPoints} from '../../tools/walk-controls.mjs'
import {world} from '../../dist/world.js'
import {profileKey} from '../../dist/delivery.js'
import {outbound} from '../../tools/station-drive.mjs'

const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:640,height:360}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  // Use the viewer's maximum simulation step to keep steering reproducible.
  await page.addInitScript(()=>{
    const request=window.requestAnimationFrame.bind(window)
    let last=-1,clock=performance.now()
    window.requestAnimationFrame=callback=>request(now=>{
      if(now!==last){last=now;clock+=50}
      callback(clock)
    })
  })
  await page.goto(new URL('../../dist/index.html?activity=off&post=0',import.meta.url).href)
  const ready=()=>page.waitForFunction(()=>window.ready&&window.stats?.walking&&window.stats.clear)
  const stats=()=>page.evaluate(()=>window.stats)
  const freeRoam=async()=>{
    assert.ok(await page.locator('#journey').isHidden())
    assert.ok(await page.locator('#gps').isHidden())
    const profile=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),profileKey)
    assert.equal(profile.progress.stage,'free')
    assert.equal(profile.progress.paid,0)
    return profile
  }
  await ready()
  await page.waitForFunction(k=>localStorage.getItem(k)!==null,profileKey)
  await freeRoam()
  const walk=points=>walkPoints(page,points)
  const {x,z,dx,north}=world.drives[0],length=Math.hypot(dx,north)
  await walk([...world.centre.fromCafe.slice(1,-1),[x-1.6*north/length,z-1.6*dx/length]])
  await ready()
  await page.keyboard.press('e')
  await page.waitForFunction(()=>window.drive?.clear)
  await page.evaluate(async points=>{
    const held=new Set()
    function hold(code,on){
      if(held.has(code)===on)return
      window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))
      if(on)held.add(code)
      else held.delete(code)
    }
    let stalled=0,i=0
    for(let n=0;n<6000;n++){
      await new Promise(r=>requestAnimationFrame(r))
      const {x,z}=window.stats,{speed:v,a,steer,blocked,clear}=window.drive
      stalled=blocked?stalled+1:0
      if(stalled>10||!clear)throw Error('Drive stalled at '+[i,x,z,a])
      const [tx,tz]=points[i],d=Math.hypot(tx-x,tz-z),last=i===points.length-1
      if(!last&&d<5){i++;continue}
      const error=Math.atan2(tx-x,z-tz)-a
      const angle=Math.atan2(Math.sin(error),Math.cos(error))
      const control=angle-steer*(.26+v*.05)
      const brake=last&&d<1.6+v*v/18
      hold('Space',brake||d<14&&v>5)
      hold('KeyW',!brake&&v<(Math.abs(angle)>.28||d<25?4:9))
      hold('KeyA',control<-.018)
      hold('KeyD',control>.018)
      if(brake&&v===0){
        for(const code of held)hold(code,false)
        window.testHeading=a
        return
      }
    }
    throw Error('Drive timed out at '+i)
  },outbound)
  await page.waitForFunction(()=>window.ready)
  await page.keyboard.press('e')
  await ready()
  const parked=await stats()
  assert.ok(Math.hypot(parked.x+710,parked.z-46)<4)
  assert.equal(parked.cells,9)
  await freeRoam()
  const station=world.station.walk
  const square=world.station.stops.find(s=>s.id==='largo-da-estacao').at
  // Go around the parked Ria on both legs.
  await walk([[-709,50],[-714,50],...station.slice(square)])
  await ready()
  console.log('Reached',world.station.stops.at(-1).name)
  await walk([...station.slice(square,-1).reverse(),[-713,42],...station.slice(0,square-1).reverse(),world.centre.walk[1]])
  await ready()
  console.log('Returned through Arco da Porta Nova')
  const home=await stats()
  const profile=await freeRoam()
  assert.ok(!profile.driving&&Math.hypot(profile.ria.x-parked.x,profile.ria.z-parked.z)<3)
  await page.keyboard.press('f')
  await page.waitForFunction(()=>!window.stats.walking&&!window.drive)
  // Boost for a fixed number of frames. Reversing along the same bearing
  // should return to the same pavement after the centre has been evicted.
  async function fly(code){
    await page.evaluate(async code=>{
      const key=(code,held)=>window.dispatchEvent(new KeyboardEvent(held?'keydown':'keyup',{code}))
      const frames=async n=>{while(n-- > 0)await new Promise(r=>requestAnimationFrame(r))}
      key('ShiftLeft',true)
      if(code==='KeyW'){
        const canvas=document.querySelector('body>canvas')
        const movementX=Math.round((Math.PI/2-window.testHeading)/.004)
        canvas.dispatchEvent(new PointerEvent('pointermove',{buttons:1,movementX}))
        window.testHeading+=movementX*.004
        key('KeyE',true)
        await frames(38)
        key('KeyE',false)
      }
      key(code,true)
      await frames(550)
      key(code,false)
      key('ShiftLeft',false)
    },code)
    await page.waitForFunction(()=>window.ready&&window.stats.cells===9)
  }
  await fly('KeyW')
  const east=await stats()
  assert.ok(east.x>760&&east.buildings>0&&east.y>home.y+45)
  await fly('KeyS')
  await page.keyboard.press('f')
  await ready()
  const landed=await stats()
  assert.ok(Math.hypot(home.x-landed.x,home.z-landed.z,home.y-landed.y)<.01)
  assert.equal(landed.buildings,home.buildings)
  await walk([world.centre.walk[0]])
  await ready()
  await freeRoam()
  assert.deepEqual(errors,[])
  console.log('Offline free roam, station drive, return walk, flight and landing passed')
}finally{await browser.close()}
