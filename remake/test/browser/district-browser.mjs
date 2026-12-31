import assert from 'node:assert/strict'
import {launchBrowser} from '../../tools/browser.mjs'
import {drives} from '../../dist/drive.js'
const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(new URL('../../dist/index.html?play',import.meta.url).href)
  await page.waitForFunction(()=>window.ready&&window.stats?.walking)
  await page.keyboard.press('m')
  await page.waitForSelector('aside:visible')
  await page.screenshot({path:'../.cache/remake/district.png'})
  await page.keyboard.press('m')
  for(const n of [1,3,4,5,2]){
    const route=drives[n-1]
    await page.keyboard.press(String(n))
    await page.waitForFunction(({x,z})=>window.ready&&window.stats.x===x&&window.stats.z===z&&window.drive?.clear,route)
    const stats=await page.evaluate(()=>window.stats)
    assert.equal(stats.cells,9)
    if(n===5){
      await page.keyboard.press('l')
      await page.waitForFunction(()=>document.querySelector('#activity').textContent.includes('Sunset'))
      await page.keyboard.press('l')
      await page.waitForFunction(()=>document.querySelector('#activity').textContent.includes('Day'))
    }
    console.log(route.name,stats.buildings)
  }
  await page.evaluate(()=>{
    window.timings=[]
    let previous
    const sample=now=>{
      if(previous) window.timings.push(now-previous)
      previous=now
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
  await page.keyboard.down('w')
  for(const z of [280,185,121,90]){
    await page.waitForFunction(z=>window.ready&&window.stats.z<z,z)
    const stats=await page.evaluate(()=>({...window.stats,fit:window.drive.clear,speed:window.drive.speed,nearby:window.activity.agents.length}))
    assert.equal(stats.cells,9)
    assert.ok(stats.fit&&stats.speed>0&&stats.nearby>0)
    console.log(stats.z,stats.speed,stats.buildings,stats.nearby)
  }
  await page.keyboard.up('w')
  const times=await page.evaluate(()=>window.timings)
  times.sort((a,b)=>a-b)
  console.log('Standard drive', {fps:1000*times.length/times.reduce((a,b)=>a+b,0),
    p95:times[Math.floor(times.length*.95)],max:times.at(-1)})
  await page.keyboard.press('v')
  await page.waitForFunction(()=>window.ready&&window.stats.walking&&window.stats.x===-359.8)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
