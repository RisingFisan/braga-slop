import {launchBrowser} from '../../tools/browser.mjs'
import assert from 'node:assert/strict'
import {site,bearing,along,span,end,drop} from '../../dist/crossing.js'

const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  page.setDefaultTimeout(16000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const url=new URL('../../dist/index.html',import.meta.url)
  const {keyboard}=page
  const visit=async params=>{
    url.search=new URLSearchParams(params)
    await page.goto(url.href)
    await page.waitForFunction(()=>window.ready&&window.stats?.walking)
  }
  const heading=bearing*180/Math.PI
  const centre=site(0,0)
  await visit({...site(0,11),heading:heading-90,activity:'off'})
  const start=await page.evaluate(()=>window.stats)
  await keyboard.down('ShiftLeft')
  await keyboard.down('w')
  await page.waitForFunction(x=>window.stats.x<x,centre.x)
  const deck=await page.evaluate(()=>window.stats)
  assert.ok(!await page.evaluate(()=>window.lower))
  await page.waitForFunction(x=>window.stats.x<x-4,centre.x)
  await keyboard.up('w')
  await keyboard.up('ShiftLeft')
  assert.ok(start.x>deck.x&&deck.clear)
  await visit({...site(-span-3,0),heading,activity:'off'})
  await keyboard.down('ShiftLeft')
  await keyboard.down('w')
  await page.waitForFunction(x=>window.stats.x>x,centre.x)
  const lower=await page.evaluate(()=>window.stats)
  assert.ok(Math.abs(deck.y-lower.y-drop)<.15)
  await keyboard.press('f')
  await page.waitForFunction(()=>document.querySelector('output').textContent.includes('Leave the underpass'))
  await page.waitForFunction(x=>window.stats.x>x,site(span+1,0).x)
  await keyboard.up('w')
  await keyboard.up('ShiftLeft')
  assert.ok(await page.evaluate(()=>window.lower&&window.stats.walking&&window.view.clear))
  await visit({activity:'standard'})
  await keyboard.press('6')
  await page.waitForFunction(()=>window.ready&&window.drive?.clear&&window.lower)
  await page.evaluate(()=>{
    window.failures=0
    const sample=()=>{
      if(window.drive&&(!window.drive.clear||!window.view.clear||window.stats.cells!==9)) window.failures++
      requestAnimationFrame(sample)
    }
    sample()
  })
  await keyboard.down('w')
  await page.waitForFunction(x=>window.stats.x>x&&window.lower,centre.x)
  const under=await page.evaluate(()=>window.stats)
  assert.ok(Math.abs(under.y+.5-lower.y)<.2)
  await page.waitForFunction(x=>window.ready&&!window.lower&&window.stats.x>x,site(end+1,.25).x)
  await keyboard.up('w')
  const exit=await page.evaluate(()=>window.stats)
  assert.ok(along(exit.x,exit.z)>end)
  assert.equal(await page.evaluate(()=>window.failures),0)
  await keyboard.press('v')
  await page.waitForFunction(()=>window.ready&&window.stats.walking&&window.stats.x===-359.8)
  assert.deepEqual(errors,[])
  console.log('Walked both levels and drove through with surface traffic', {deck,lower,exit})
}finally{await browser.close()}
