// Long, continuous offline traversal. Fixed simulation steps stress streaming
// independently of the monitor refresh rate. Use profile.mjs for timings.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {launchBrowser} from './browser.mjs'
import {world} from '../dist/world.js'
import {sights} from '../dist/navigation.js'

const out=new URL('../../.cache/remake/flight/',import.meta.url)
await mkdir(out,{recursive:true})
const browser=await launchBrowser({args:['--disable-frame-rate-limit','--disable-gpu-vsync']})
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addInitScript(()=>{
    const request=window.requestAnimationFrame.bind(window)
    let last=-1,clock=performance.now()
    window.requestAnimationFrame=callback=>request(now=>{
      if(now!==last){last=now;clock+=50}
      callback(clock)
    })
  })
  await page.goto(new URL('../dist/index.html?activity=off&post=0&heading=0&first',import.meta.url).href)
  const ready=()=>page.waitForFunction(()=>window.ready&&window.stats?.cells===9)
  await ready()
  const start=await page.evaluate(()=>window.stats)
  assert.ok(start.walking&&start.clear)
  let yaw=0
  for(const id of ['central','bragaparque','campus','bom','sameiro','minho','ponte','station','nova','home']){
    const point=id==='home'?world.spawn:sights.find(s=>s.id===id).point
    await page.keyboard.press('f')
    await page.waitForFunction(()=>!window.stats.walking)
    const result=await page.evaluate(async({point,yaw})=>{
      const canvas=document.querySelector('body>canvas')
      const frame=()=>new Promise(r=>requestAnimationFrame(r))
      const key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
      const distance=()=>Math.hypot(point.x-stats.x,point.z-stats.z)
      const length=distance()
      key('ShiftLeft',true)
      key('KeyE',true)
      for(let n=0;n<36;n++) await frame()
      key('KeyE',false)
      key('KeyW',true)
      let fast=true,turns=0
      while(distance()>.36){
        if(++turns>length+100) throw Error('Flight stalled at '+JSON.stringify(stats))
        const angle=Math.atan2(point.x-stats.x,stats.z-point.z)
        const movementX=Math.round((angle-yaw)/.004)
        if(movementX){
          canvas.dispatchEvent(new PointerEvent('pointermove',{buttons:1,movementX}))
          yaw+=movementX*.004
        }
        if(fast&&distance()<3){fast=false;key('ShiftLeft',false)}
        await frame()
        if(!Number.isFinite(stats.y)||stats.cells!==9) throw Error('Missing ground in flight')
      }
      key('KeyW',false)
      key('ShiftLeft',false)
      await frame()
      return {yaw,length}
    },{point,yaw})
    yaw=result.yaw
    await ready()
    const above=await page.evaluate(()=>window.stats)
    assert.ok(above.clear&&Number.isFinite(above.y)&&above.buildings>0,id+' landing '+JSON.stringify(above))
    await page.keyboard.press('f')
    await page.waitForFunction(()=>window.stats.walking&&window.stats.clear)
    const ground=await page.evaluate(()=>window.stats)
    assert.ok(Math.hypot(point.x-ground.x,point.z-ground.z)<.4&&above.y-ground.y>55,id)
    if(id==='home') assert.equal(ground.buildings,start.buildings)
    await page.screenshot({path:fileURLToPath(new URL(id+'.png',out))})
    // Try all four directions so a wall behind the arrival cannot mask a frozen player.
    const moved=await page.evaluate(async()=>{
      const {x,z}=stats
      for(const code of ['KeyW','KeyS','KeyA','KeyD']){
        dispatchEvent(new KeyboardEvent('keydown',{code}))
        for(let i=0;i<6;i++)await new Promise(r=>requestAnimationFrame(r))
        dispatchEvent(new KeyboardEvent('keyup',{code}))
        if(stats.walking&&stats.clear&&Math.hypot(x-stats.x,z-stats.z)>.3)return true
      }
      return false
    })
    assert.ok(moved,id+' walking after landing')
    console.log(id,Math.round(result.length),'m',ground.buildings,'buildings')
    assert.deepEqual(errors,[])
  }
}finally{await browser.close()}
