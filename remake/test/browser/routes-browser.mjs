import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {launchBrowser} from '../../tools/browser.mjs'
import {walkPoints} from '../../tools/walk-controls.mjs'
import {world} from '../../dist/world.js'
import {profileKey} from '../../dist/delivery.js'

const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(new URL('../../dist/index.html?activity=off',import.meta.url).href)
  await page.waitForFunction(k=>window.ready&&window.stats?.walking&&localStorage.getItem(k),profileKey)
  const open=async()=>{
    await page.keyboard.press('m')
    await page.waitForSelector('#exploreRoute')
  }
  const route=page.locator('#exploreRoute')
  const stops=page.locator('#placeResults button:visible')
  const start=page.getByRole('button',{name:'Start route',exact:true})
  const gps=page.locator('#gps span')
  await open()
  await page.locator('#placeCategory').selectOption('shopping')
  assert.deepEqual((await stops.allTextContents()).map(s=>s.split('　')[1]).sort(),
    ['Braga Parque','BragaShopping','Minho Center','Nova Arcada'])
  for(const trip of world.explorationRoutes){
    await route.selectOption(trip.id)
    const forward=await stops.allTextContents()
    assert.equal(forward.length,trip.stops.length)
    await page.getByLabel('Reverse route').check()
    assert.deepEqual(await stops.allTextContents(),forward.reverse())
  }
  await route.selectOption('historic')
  await page.screenshot({path:fileURLToPath(new URL('../../../.cache/remake/phase3-historic-map.png',import.meta.url))})
  await start.click()
  await page.waitForSelector('#gps:visible')
  assert.match(await gps.innerText(),/1\/8 · Arco da Porta Nova/)
  await walkPoints(page,[world.centre.walk[0]])
  await page.waitForFunction(()=>document.querySelector('#gps span').textContent.includes('2/8 · Sé de Braga'))
  await open()
  assert.equal(await route.inputValue(),'historic')
  assert.match(await page.locator('#placeResults [aria-pressed=true]').innerText(),/Sé de Braga/)
  await stops.nth(4).click()
  await start.click()
  await page.waitForFunction(()=>document.querySelector('#gps span').textContent.includes('5/8 · Arcada'))
  await open()
  await page.locator('#clearPin').click()
  await page.getByRole('searchbox').fill('Sameiro')
  assert.equal(await route.inputValue(),'')
  assert.equal(await stops.count(),2)
  await page.getByRole('button',{name:'Set waypoint',exact:true}).click()
  await page.waitForFunction(()=>document.querySelector('#gps span').textContent.includes('Sameiro'))
  assert.doesNotMatch(await gps.innerText(),/\d+\//)
  assert.deepEqual(errors,[])
  console.log('Offline exploration routes, reverse order, waypoint handover and cancellation passed')
}finally{await browser.close()}
