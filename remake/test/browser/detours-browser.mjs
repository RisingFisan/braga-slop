import assert from 'node:assert/strict'
import {launchBrowser} from '../../tools/browser.mjs'
import {directions} from '../../dist/navigation.js'
import {walk} from '../../dist/world/itineraries.js'

const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:960,height:540}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  for(const [name,x,z] of [['Largo da Estação',-727.45,100.6],['Avenida Central',194.1,-197.9]]){
    assert.equal(directions({x,z},walk[0]),undefined)
    const url=new URL('../../dist/index.html',import.meta.url)
    url.search=new URLSearchParams({activity:'off',x,z})
    await page.goto(url.href)
    await page.waitForFunction(()=>window.ready&&window.stats?.cells===9,null,{timeout:60000})
    const start=await page.evaluate(()=>window.stats)
    assert.ok(start.walking&&start.clear&&Math.hypot(start.x-x,start.z-z)<.01)
    await page.keyboard.press('m')
    assert.equal(await page.locator('#mapActions span').innerText(),'Arco da Porta Nova')
    await page.click('#setPin')
    assert.match(await page.locator('#gps:visible').innerText(),/Next turn\s+Arco da Porta Nova/)
    console.log(name,'to Arco da Porta Nova has turn guidance with resident collision')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
