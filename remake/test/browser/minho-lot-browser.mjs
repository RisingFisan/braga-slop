import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {launchBrowser} from '../../tools/browser.mjs'
import {A,xy,ramp} from '../../shared/world/sites/minhocenter.js'

const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  const [x,z]=xy(ramp.u,ramp.top-6),url=new URL('../../dist/index.html',import.meta.url)
  url.search=new URLSearchParams({play:1,activity:'off',clean:1,x,z,heading:180+A*180/Math.PI,pitch:-6})
  await page.goto(url.href)
  await page.waitForFunction(()=>window.ready&&window.stats?.walking)
  const stats=()=>page.evaluate(()=>window.stats)
  const start=await stats()
  await page.keyboard.down('ShiftLeft')
  for(const [key,distance] of [['w',44],['s',2]]){
    await page.keyboard.down(key)
    try{
      await page.waitForFunction(({x,z,key,distance})=>{
        const d=Math.hypot(window.stats.x-x,window.stats.z-z)
        return key==='w'?d>distance:d<distance
      },{x,z,key,distance})
    }finally{await page.keyboard.up(key)}
    const current=await stats()
    assert.ok(current.clear)
    assert.equal(await page.evaluate(()=>window.lower),key==='w')
    assert.ok(Math.abs(start.y-current.y-(key==='w'?4.4:0))<.2)
    if(key==='w'){
      await page.screenshot({path:fileURLToPath(new URL('../../../.cache/remake/lot-inside.png',import.meta.url))})
      await page.keyboard.press('3')
      await page.waitForFunction(([x,z])=>window.ready&&window.drive?.clear&&
        Math.hypot(window.stats.x-x,window.stats.z-z)>500,[x,z])
      await page.keyboard.press('v')
      await page.waitForFunction(()=>window.ready&&window.stats.walking&&window.lower)
      assert.deepEqual(await stats(),current)
    }
  }
  console.log('Minho Center P-1 descent, eviction, return and ascent passed')
  await page.keyboard.up('ShiftLeft')
  // Follow the exterior stair and both street portals to the first aisle.
  // Reverse out along the same line to test both level transitions.
  for(const v of [12.5,28,19]){
    const car=v!==12.5,[x,z]=xy(-38,v),heading=A*180/Math.PI+90
    url.search=new URLSearchParams({play:1,activity:'off',clean:1,x,z,heading,
      ...(car?{car:[x,z,heading].join(',')}:{})})
    await page.goto(url.href)
    await page.waitForFunction(car=>window.ready&&(car?window.drive?.clear:window.stats?.walking),car)
    const before=await stats()
    if(!car) await page.keyboard.down('ShiftLeft')
    for(const key of ['w','s']){
      const entering=key==='w'
      await page.keyboard.down(key)
      try{
        await page.waitForFunction(({z,entering,car})=>entering?
          window.stats.z-z>(car?25:20):window.stats.z-z<1,{z,entering,car})
      }finally{await page.keyboard.up(key)}
      if(car){
        await page.keyboard.down('Space')
        await page.waitForFunction(()=>window.drive.speed===0)
        await page.keyboard.up('Space')
        assert.ok(await page.evaluate(()=>window.drive.clear))
      }
      const now=await stats()
      assert.equal(await page.evaluate(()=>window.lower),car&&entering)
      assert.ok(Math.abs(now.y-before.y-(!car&&entering?4.4:0))<.25)
      if(!car) assert.ok(now.clear)
    }
    await page.keyboard.up('ShiftLeft')
    console.log('Minho street return passed',v)
  }
}finally{await browser.close()}
