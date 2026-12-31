import {launchBrowser} from '../../tools/browser.mjs'
import {boarding,INCLINE,railLocal,stationFloor} from '../../sites/elevador.mjs'
import {eyeHeight} from '../../dist/walk.js'
import {stepSeconds} from '../../dist/game/simulation.js'
import {rideSeconds} from '../../dist/funicular.js'
import {mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const browser=await launchBrowser()
try{
  const path=fileURLToPath(new URL('../../../.cache/remake/presets',import.meta.url))
  await mkdir(path,{recursive:true})
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
  const backend=process.env.ELEVADOR_BACKEND??'webgpu'
  const url=new URL('../../dist/index.html',import.meta.url)
  url.search=new URLSearchParams({x:boarding[0][0],z:boarding[0][1],heading:84.22,pitch:9,
    first:'1',play:'1',activity:'off',backend})
  // Drive the normal frame loop to repeatable inspection points. Only the
  // animation timestamp is held. Streaming, input and rendering keep running,
  // so switching the camera cannot advance the car past the fault.
  await page.addInitScript(seconds=>{
    const request=window.requestAnimationFrame.bind(window)
    let stamp,last
    window.requestAnimationFrame=cb=>request(real=>{
      if(real===last) return cb(stamp)
      last=real
      if(window.funicular&&window.rideTarget<1){
        const remaining=(window.rideTarget-window.funicular.progress)*1000*seconds
        stamp+=Math.max(0,Math.min(50,remaining))
      }else stamp=real
      cb(stamp)
    })
  },rideSeconds)
  // The trip advances in whole simulation ticks. Stop at the first
  // representable instant at or after each requested inspection point.
  const ticks=rideSeconds/stepSeconds
  const checkpoint=fraction=>Math.ceil(fraction*ticks)/ticks
  const hold=async fraction=>{
    const progress=checkpoint(fraction)
    await page.evaluate(t=>{window.rideTarget=t},progress)
    await page.waitForFunction(t=>Math.abs(window.funicular?.progress-t)<1e-7,progress)
    assert.ok(Math.abs((await state()).trip.progress-progress)<1e-7)
  }
  const shot=async (label,clear=false)=>page.screenshot({
    path:path+'funicular-'+backend+'-'+label+'.png',
    style:clear?'body > :not(canvas) { visibility: hidden !important }':undefined
  })
  const state=()=>page.evaluate(()=>({player:window.stats,trip:window.funicular,
    ready:window.ready,lower:window.lower,backend:window.backend,hint:document.querySelector('#prompt').textContent}))
  const atStop=async stop=>{
    await page.waitForFunction(()=>window.ready&&window.stats?.cells===9&&!window.funicular)
    const {player:p,hint,lower,backend:api}=await state()
    console.log('Station',stop,api,p,hint)
    if(backend==='webgl') assert.equal(api,'webgl2')
    const [x,z]=boarding[stop]
    assert.ok(p.walking&&p.clear&&!lower)
    assert.ok(Math.hypot(p.x-x,p.z-z)<.02)
    assert.ok(Math.abs(p.y-eyeHeight-stationFloor(x,z))<.003)
    assert.match(hint,stop?/Descend to Tenões/:/Ascend to Bom Jesus/)
  }
  await page.goto(url.href)
  await atStop(0)
  await shot('tenoes')
  for(const up of [true,false]){
    const label=up?'up':'down'
    await page.evaluate(t=>{window.rideTarget=t},checkpoint(.024))
    await page.keyboard.press('e')
    await hold(.024)
    assert.equal((await state()).trip.up,up)
    await shot(label+'-cabin')
    const toggle=async exterior=>{
      await page.keyboard.press('c')
      await page.waitForFunction(on=>window.funicular?.exterior===on,exterior)
    }
    const pair=async (name,exterior)=>{
      await shot(label+'-'+name)
      await toggle(true)
      await shot(label+'-'+exterior)
      await toggle(false)
    }
    await toggle(true)
    await shot(label+'-departure')
    await toggle(false)
    for(const code of ['e','v','y','f','r']) await page.keyboard.press(code)
    await hold(.21)
    await pair('track','exterior')
    await hold(.5)
    const {trip,player}=await state()
    const {u}=railLocal(player.x,player.z)
    assert.ok(u>INCLINE.length*.33&&u<INCLINE.length*.67)
    assert.equal(trip.up,up)
    await pair('midpoint','passing')
    await page.keyboard.press('m')
    await page.waitForSelector('#chart:visible')
    assert.ok(await page.locator('#travel').isDisabled())
    await page.evaluate(async()=>{
      window.rideTarget=.56
      for(let i=0;i<4;i++) await new Promise(requestAnimationFrame)
    })
    assert.equal((await state()).trip.progress,trip.progress,'moving while the map is open')
    await page.keyboard.press('Escape')
    await page.waitForSelector('#chart',{state:'hidden'})
    await hold(.74)
    await pair('hillside','approach')
    await hold(.910001)
    assert.match((await state()).hint,/91%/)
    await pair('arrival','arrival-outside')
    await shot(label+'-arrival-clear',true)
    await hold(.993)
    await pair('buffer','terminus')
    await page.evaluate(()=>{window.rideTarget=1})
    await atStop(up?1:0)
    await shot(label+'-exit')
  }
  // Travel far enough to evict all three parts of the line, then return
  // to the top and the bottom through their public map pins.
  for(const [name,stop] of [[/Sé de Braga$/,null],[/Elevador do Bom Jesus · Topo$/,1],[/Elevador do Bom Jesus · Tenões$/,0]]){
    await page.keyboard.press('m')
    await page.getByRole('button',{name}).click()
    await page.getByRole('button',{name:'Fast Travel',exact:true}).click()
    if(stop===null) await page.waitForFunction(()=>window.ready&&window.stats.x<250&&window.stats.clear)
    else{
      await page.waitForFunction(([x,z])=>window.ready&&Math.hypot(window.stats.x-x,window.stats.z-z)<.02,boarding[stop])
      await atStop(stop)
    }
  }
  assert.deepEqual(errors,[])
  console.log('Rode both ways through streamed cells with cabin and exterior cameras.')
}finally{await browser.close()}
