import assert from 'node:assert/strict'
import {launchBrowser} from '../../tools/browser.mjs'

const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const url=new URL('../../dist/index.html?play',import.meta.url)
  await page.goto(url.href)
  await page.waitForFunction(()=>window.ready&&window.stats?.walking)
  const {keyboard}=page
  const stats=()=>page.evaluate(()=>window.stats)
  const start=await stats()
  await page.evaluate(()=>{
    const {x,z,cos,sin}=window.fixture.cafe
    window.depth=()=>(window.stats.x-x)*sin-(window.stats.z-z)*cos
    window.obstructed=0
    function sample(){
      if(window.ready&&window.stats.walking&&(!window.stats.clear||!window.view.clear||window.stats.cells!==9))
        window.obstructed++
      requestAnimationFrame(sample)
    }
    sample()
  })
  await keyboard.press('i')
  await page.waitForFunction(()=>Math.abs(window.depth()+2.4)<.01&&!window.indoors)
  assert.ok((await stats()).clear)
  await keyboard.down('w')
  await page.waitForFunction(()=>window.indoors&&window.depth()>.6&&window.view.visible)
  await keyboard.down('ShiftLeft')
  await page.waitForFunction(()=>window.depth()>4.64&&window.motion.blend<.1)
  await keyboard.up('w')
  await keyboard.up('ShiftLeft')
  const counter=await stats()
  assert.ok(counter.clear&&await page.evaluate(()=>window.depth()<4.66))
  assert.equal(await page.locator('header b').innerText(),'Café')
  await keyboard.press('f')
  await page.waitForFunction(()=>document.querySelector('output').textContent.includes('Step outside'))
  assert.ok((await stats()).walking)
  await keyboard.press('3')
  await page.waitForFunction(()=>window.ready&&window.drive?.clear&&window.stats.x>650&&!window.indoors)
  await keyboard.press('v')
  await page.waitForFunction(()=>window.ready&&window.indoors&&window.view.visible&&window.stats.walking)
  assert.deepEqual(await stats(),counter)
  await keyboard.press('c')
  await page.waitForFunction(()=>!window.view.third&&!window.view.visible)
  await keyboard.down('s')
  await page.waitForFunction(()=>!window.indoors&&window.depth()<-1)
  await keyboard.up('s')
  assert.equal(await page.locator('header b').innerText(),'Central Braga')
  await keyboard.press('r')
  await page.waitForFunction(()=>window.view.third&&window.stats.x===-359.8)
  assert.deepEqual(await stats(),start)
  assert.equal(await page.evaluate(()=>window.obstructed),0)

  // Flying above the open aisle must not allow landing through the roof.
  url.search=new URLSearchParams({x:counter.x,z:counter.z,y:20})
  await page.goto(url.href)
  await page.waitForFunction(()=>window.ready&&window.stats&&!window.stats.walking)
  await keyboard.press('f')
  await page.waitForFunction(()=>document.querySelector('output').textContent.includes('Move clear'))
  assert.equal((await stats()).walking,false)
  assert.deepEqual(errors,[])
  console.log('Café entry, counter, unload, return, exit and roof checks passed',counter)
}finally{await browser.close()}
