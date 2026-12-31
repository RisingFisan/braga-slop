import assert from 'node:assert/strict'
import {launchBrowser} from '../../tools/browser.mjs'
import {walkPoints} from '../../tools/walk-controls.mjs'
import {world} from '../../dist/world.js'
import {profileKey} from '../../dist/delivery.js'

const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:960,height:540}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  // Advance the simulation once per frame, even when several callbacks run.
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
  await ready()
  await page.waitForFunction(key=>localStorage.getItem(key)!==null,profileKey)
  const gps=page.locator('#gps')
  const checkArrival=async()=>{
    await ready()
    assert.ok(await gps.isHidden())
    assert.ok(await page.locator('#journey').isHidden())
    const progress=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).progress,profileKey)
    assert.equal(progress.stage,'free')
    assert.equal(progress.paid,0)
  }
  const {walk,stops}=world.station
  const square=stops.find(stop=>stop.id==='largo-da-estacao').at
  await walkPoints(page,[walk[0]])
  await checkArrival()
  const leg=async(category,name,approach,finish)=>{
    await page.keyboard.press('m')
    await page.selectOption('#placeCategory',category)
    const places=page.locator('#places button:visible')
    if(category==='transport'){
      assert.equal(await places.filter({hasText:'Campo das Hortas'}).count(),0)
      assert.equal(await places.filter({hasText:'Largo da Estação'}).count(),1)
    }
    await places.filter({hasText:name}).click()
    await page.click('#setPin')
    const label=gps.locator('span:visible')
    assert.equal(await label.innerText(),name)
    await walkPoints(page,approach)
    assert.equal(await label.innerText(),name)
    await walkPoints(page,finish)
    await checkArrival()
    console.log('Reached',name)
  }
  await leg('transport','Rotunda Estação I',walk.slice(1,square+1),walk.slice(square+1))
  await leg('landmark','Arco da Porta Nova',walk.slice(square,-1).reverse(),walk.slice(0,square).reverse())
  assert.deepEqual(errors,[])
  console.log('Offline station GPS round trip passed')
}finally{await browser.close()}
