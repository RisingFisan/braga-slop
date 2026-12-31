import assert from 'node:assert/strict'
import {launchBrowser} from '../../tools/browser.mjs'
import {levels} from '../../dist/activity.js'
import {mkdir,writeFile} from 'node:fs/promises'

const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(new URL('../../dist/index.html?drive=3&activity=off',import.meta.url).href)
  await page.waitForFunction(()=>window.ready&&window.renderedActivity&&window.drive?.clear)
  const report=[]
  for(const [level,limit] of Object.entries(levels)){
    if(level!=='off') await page.keyboard.press('t')
    await page.waitForFunction(value=>window.activity.level===value&&
      document.querySelector('#activity').textContent.includes(value),level)
    const result=await page.evaluate(async()=>{
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      // Warm shaders and pooled meshes before measuring this fixed viewpoint.
      const warm=await frame()
      while(await frame()-warm<1000){}
      const start=await frame()
      let prev=start
      const times=[]
      const initial=new Map(window.activity.agents.map(a=>[a,{x:a.x,z:a.z}]))
      while(prev-start<4000){
        const now=await frame()
        times.push(now-prev)
        prev=now
      }
      times.sort((a,b)=>a-b)
      const agents=window.activity.agents.filter(a=>!a.rider)
      const count=foot=>agents.filter(a=>a.foot===foot).length
      const moved=foot=>agents.some(a=>a.foot===foot&&initial.has(a)&&
        Math.hypot(a.x-initial.get(a).x,a.z-initial.get(a).z)>1)
      return {level:window.activity.level,cars:count(false),people:count(true),
        carMoved:moved(false),personMoved:moved(true),fps:+(1000*times.length/(prev-start)).toFixed(1),
        p95:+times[Math.floor(times.length*.95)].toFixed(1),worst:+times.at(-1).toFixed(1)}
    })
    console.log(result)
    report.push(result)
    assert.ok(result.cars<=limit.cars&&result.people<=limit.people)
    assert.equal(result.carMoved,level!=='off')
    assert.equal(result.personMoved,level!=='off')
  }
  await page.keyboard.press('t')
  await page.waitForFunction(()=>window.activity.level==='off'&&!window.activity.agents.length)
  assert.deepEqual(errors,[])
  await mkdir('../.cache/remake',{recursive:true})
  await writeFile('../.cache/remake/activity.json',JSON.stringify(report,null,2))
}finally{await browser.close()}
