import {launchBrowser} from '../../tools/browser.mjs'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

const browser=await launchBrowser()
try{
  await mkdir('../.cache/remake',{recursive:true})
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  for(const [key,name] of [['y','Bicycle'],['u','Scooter']]){
    const url=new URL('../../dist/index.html?play&activity=off&x=409.9&z=430&heading=156.8&pitch=-14',import.meta.url)
    await page.goto(url.href)
    await page.waitForFunction(()=>window.ready&&window.stats?.cells===9)
    await page.keyboard.press(key)
    await page.waitForFunction(name=>document.querySelector('output').textContent.startsWith(name),name,{timeout:8000})
    await page.keyboard.down('w')
    await page.waitForFunction(()=>window.stats.z>433&&document.querySelector('output').textContent.includes('Cycle track'))
    await page.screenshot({path:'../.cache/remake/'+name+'.png'})
    await page.keyboard.up('w')
    await page.keyboard.down('Space')
    await page.waitForFunction(()=>document.querySelector('output').textContent.includes('· 0 km/h'))
    await page.keyboard.up('Space')
    assert.ok(await page.evaluate(()=>window.stats.clear&&window.view.visible))
    await page.keyboard.press('e')
    await page.waitForFunction(()=>!document.querySelector('output').textContent.includes('dismount'))
    console.log(name,'rode and dismounted')
  }
  await page.goto(new URL('../../dist/index.html?play&activity=off&x=416.5&z=440.56&heading=66.4&pitch=-14',import.meta.url).href)
  await page.waitForFunction(()=>window.ready&&window.stats?.cells===9)
  await page.keyboard.press('y')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>window.stats.x>429&&document.querySelector('output').textContent.includes('Cycle track'),null,{timeout:12000})
  await page.keyboard.up('w')
  assert.ok(await page.evaluate(()=>window.stats.clear))
  console.log('Crossed Avenida da Liberdade')
  await page.goto(new URL('../../dist/index.html?play&backend=webgl&activity=busy&x=414&z=434&y=5&heading=43&pitch=-18',import.meta.url).href)
  await page.waitForFunction(()=>window.ready&&window.renderedActivity&&window.stats?.cells===9)
  const riders=await page.evaluate(()=>window.activity.agents.filter(a=>a.rider).map(({x,z,slot,rider})=>({x,z,slot,rider})))
  await page.waitForFunction(start=>['bicycle','scooter'].every(kind=>window.activity.agents.some(a=>
    a.rider===kind&&start.some(p=>a.slot===p.slot&&Math.hypot(a.x-p.x,a.z-p.z)>1))),riders)
  await page.screenshot({path:'../.cache/remake/ambient-webgl.png'})
  await page.keyboard.press('t')
  await page.waitForFunction(()=>window.activity.level==='stress'&&window.activity.agents.some(a=>a.rider))
  await page.keyboard.press('t')
  await page.waitForFunction(()=>window.activity.level==='off'&&!window.activity.agents.length)
  console.log('Both ambient rider types moved and cleared on WebGL 2')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
