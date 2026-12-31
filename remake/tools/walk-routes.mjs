// Longer offline test. Walk the same graph as the route picker in both
// directions without teleporting between stops. Allow streaming to catch up.
import assert from 'node:assert/strict'
import {launchBrowser} from './browser.mjs'
import {walkPoints} from './walk-controls.mjs'
import {world} from '../dist/world.js'
import {routeStops} from '../dist/exploration.js'
import {sights,directions} from '../dist/navigation.js'
import {walk} from '../dist/world/itineraries.js'

const ids=process.argv.slice(2)
const trips=world.explorationRoutes.filter(r=>!ids.length||ids.includes(r.id))
assert.ok(trips.length&&ids.every(id=>trips.some(r=>r.id===id)),'Unknown route')
const places=[...world.centre.stops.map(({at,id,name})=>({id,name,point:walk[at]})),...world.destinations,...sights]
const browser=await launchBrowser({args:['--disable-frame-rate-limit','--disable-gpu-vsync']})
try{
  for(const trip of trips){
    const page=await browser.newPage({offline:true,viewport:{width:800,height:450}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(()=>{
      const request=window.requestAnimationFrame.bind(window)
      let last=-1,clock=performance.now()
      window.requestAnimationFrame=callback=>request(now=>{
        if(now!==last){last=now;clock+=50}
        callback(clock)
      })
      window.testHeading=0
    })
    try{
      const first=routeStops(trip,places,false)[0].point
      const url=new URL('../dist/index.html',import.meta.url)
      url.search=new URLSearchParams({...first,heading:0,activity:'off',post:0})
      await page.goto(url.href)
      const ready=()=>page.waitForFunction(()=>window.ready&&window.stats?.walking&&window.stats.clear&&window.stats.cells===9)
      await ready()
      for(const reverse of [false,true]){
        const stops=routeStops(trip,places,reverse)
        await page.keyboard.press('m')
        await page.locator('#exploreRoute').selectOption(trip.id)
        if(reverse)await page.locator('#routeOrder input').check()
        await page.locator('#setPin').click()
        for(const [i,end] of stops.slice(1).entries()){
          await page.waitForFunction(name=>document.querySelector('#gps span').textContent.endsWith(name),end.name)
          const line=directions(stops[i].point,end.point)
          await walkPoints(page,line.map(p=>[p.x,p.z]))
          await ready()
          console.log(trip.id,stops[i].id,'to',end.id)
        }
        assert.ok(await page.locator('#gps').isHidden())
      }
      assert.deepEqual(errors,[])
    }catch(error){
      console.error(trip.id,await page.evaluate(()=>[window.stats,document.querySelector('#gps')?.innerText]),error)
      process.exitCode=1
    }finally{await page.close()}
  }
}finally{await browser.close()}
