import assert from 'node:assert/strict'
import {launchBrowser} from '../../tools/browser.mjs'
import {walkPoints} from '../../tools/walk-controls.mjs'
import {world} from '../../dist/world.js'
import {profileKey} from '../../dist/delivery.js'
import {driveToStation} from '../../tools/station-drive.mjs'
import {returnWalk} from '../../tools/station-return.mjs'

// Offline drive, GPS visit and alternative walk back through Campo das Hortas.
// The separate delivery browser suite exercises driving in Standard traffic.
const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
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
  await page.goto(new URL('../../dist/index.html?activity=quiet&post=0',import.meta.url).href)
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

  await page.waitForFunction(()=>window.activity.level==='quiet'&&
    window.activity.agents.some(a=>a.foot)&&window.activity.agents.some(a=>!a.foot))
  await driveToStation(page)
  assert.equal(await page.evaluate(()=>window.activity.level),'quiet')
  await ready()
  const parked=await stats()
  assert.ok(Math.hypot(parked.x+710,parked.z-46)<4,'Parked at '+[parked.x,parked.z])
  await page.screenshot({path:'../.cache/remake/station3-arrive.png'})
  console.log('Parked at station')

  // GPS round trip on foot: walk to Largo da Estação, pin Rotunda
  // Estação I, walk the guided leg, verify arrival.
  await freeRoam()
  const gps=page.locator('#gps')
  const station=world.station.walk
  const square=world.station.stops.find(s=>s.id==='largo-da-estacao').at

  await walk([[-709,50],[-714,50],...station.slice(square,square+1)])
  await ready()

  await page.keyboard.press('m')
  await page.selectOption('#placeCategory','transport')
  const places=page.locator('#places button:visible')
  await places.filter({hasText:'Rotunda Estação I'}).waitFor({state:'visible'})
  await places.filter({hasText:'Rotunda Estação I'}).click()
  await page.click('#setPin')
  const label=gps.locator('span:visible')
  await label.waitFor({state:'visible'})
  assert.equal(await label.innerText(),'Rotunda Estação I')
  await walk(station.slice(square+1))
  await ready()
  assert.ok(await gps.isHidden(),'GPS should hide on arrival')
  await page.screenshot({path:'../.cache/remake/station3-gps-arrive.png'})
  console.log('GPS arrival at Rotunda Estação I')

  // Leave the Ria parked. Return from the GPS destination via Largo da
  // Estação and Campo das Hortas, checking that the car stays at the station.
  await walk(returnWalk)
  await ready()
  const back=await stats()
  assert.ok(Math.hypot(back.x+377.7,back.z+24.4)<5,
    'Returned to Arco da Porta Nova at '+[back.x,back.z])
  await page.screenshot({path:'../.cache/remake/station3-return.png'})
  const profile=await freeRoam()
  assert.ok(!profile.driving&&Math.hypot(profile.ria.x-parked.x,profile.ria.z-parked.z)<3)
  console.log('Alternative return walk completed through Largo da Estação and Campo das Hortas')

  assert.deepEqual(errors,[])
  console.log('station3: outbound drive+park, GPS explore, alternative return walk passed')
}finally{await browser.close()}
