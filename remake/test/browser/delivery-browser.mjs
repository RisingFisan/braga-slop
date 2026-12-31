import {walkPoints} from '../../tools/walk-controls.mjs'
import assert from 'node:assert/strict'
import {launchBrowser} from '../../tools/browser.mjs'
import {profileKey,reward} from '../../dist/delivery.js'
import {world} from '../../dist/world.js'
import {storageKey,encode,decode} from '../../dist/authoring.js'

const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
  const key=page.keyboard
  const ready=()=>page.waitForFunction(()=>window.ready&&window.stats?.walking&&window.stats.clear)
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),profileKey)
  const press=async code=>{await key.press(code);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r(true))))}
  const traffic=process.argv.includes('--traffic')
  const centre=process.argv.includes('--walk')
  const realtime=process.argv.includes('--realtime')
  // Keep the long walk and traffic merges reproducible across GPUs.
  if((traffic||centre)&&!realtime) await page.addInitScript(()=>{
    const request=window.requestAnimationFrame.bind(window)
    let last=-1,clock=performance.now()
    window.requestAnimationFrame=callback=>request(now=>{
      if(now!==last){last=now;clock+=50}
      callback(clock)
    })
  })
  const prefix=(realtime?'realtime-':'')+(traffic?'traffic-':centre?'trip-':'')
  const shot=name=>page.screenshot({path:'../.cache/remake/'+prefix+name+'.png'})
  const reload=async()=>{
    await page.reload()
    await ready()
    if(centre) await page.click('#continue')
  }
  const prompt=async text=>{
    const hint=page.locator('#prompt:visible')
    assert.equal(await hint.innerText({timeout:4000}),'E · '+text)
  }
  async function checkCafeMap(blocked){
    await press('m')
    assert.match(await page.locator('#places button[aria-pressed=true]').innerText(),/Café/)
    assert.equal(await page.locator('#setPin').isDisabled(),blocked)
    assert.equal(await page.locator('#travel').isDisabled(),true)
    if(blocked) assert.match(await page.locator('#mapActions span').innerText(),/Entrance blocked/)
    await press('m')
  }
  const walk=points=>walkPoints(page,points)
  await page.goto(new URL('../../dist/index.html'+(centre?'':'?activity='+(traffic?'standard':'off')),import.meta.url).href)
  await ready()
  if(centre){
    await page.click('#newGame')
    if(!traffic){
      for(let i=0;i<3;i++) await press('t')
      assert.equal(await page.evaluate(()=>window.activity.level),'off')
    }
    await press('g')
    let start=0
    for(const {at,name} of world.centre.stops){
      assert.equal(await page.locator('#journey b').innerText(),name)
      assert.equal(await page.locator('#gps:visible span').innerText(),name)
      await walk(world.centre.walk.slice(start,at+1))
      await ready()
      start=at+1
      await shot('centre-'+at)
      console.log('Walked to',name)
    }
    assert.equal((await saved()).progress.stage,'free')
    await press('j')
    await walk(world.centre.fromAvenue.slice(1))
  }else{
    await press('j')
    assert.equal((await saved()).progress.stage,'collect')
    await shot('coffee-start')
    await walk(world.centre.fromCafe.slice(1))
  }
  await prompt('Collect coffee beans')
  await press('e')
  assert.equal((await saved()).progress.stage,'drive')
  if(!centre) await reload()
  async function driveLoop(){
    const {x,z,dx,north}=world.drives[0],length=Math.hypot(dx,north)
    await walk([[x-1.6*north/length,z-1.6*dx/length]])
    await prompt('Enter Ria 1.4')
    await press('e')
    await page.waitForFunction(()=>window.drive?.clear)
    if(traffic) await page.waitForFunction(()=>window.activity.level==='standard'&&
      window.activity.agents.some(a=>a.foot)&&window.activity.agents.some(a=>!a.foot))
    await shot('coffee-loop')
    await page.evaluate(async fixedClock=>{
      const points=window.fixture.world.centre.loop.map(([x,z])=>({x,z}))
      // Aim down the carriageway after the turn at Praça Municipal
      // instead of cutting across the occupied south pavement.
      points.splice(6,1,{x:-205.4,z:-173.2},{x:-217,z:-167.1})
      const held=new Set()
      function hold(code,on){
        if(held.has(code)===on) return
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))
        if(on) held.add(code)
        else held.delete(code)
      }
      let i=1,stalled=0,backing=0,frames=0
      const start=performance.now()
      while(true){
        await new Promise(r=>requestAnimationFrame(r))
        const {x,z}=window.stats,{speed:v,a,steer}=window.drive
        // A simulated frame advances by 50 ms even on software rendering.
        // Bound the trip in simulation time when using the controlled clock.
        const elapsed=fixedClock?++frames*50:performance.now()-start
        if(elapsed>110000) throw Error('Drive timed out at '+[i,x,z,a,v,stalled,window.drive.blocked]+' '+JSON.stringify(
          window.activity.agents.filter(b=>Math.hypot(b.x-x,b.z-z)<14).map(b=>
            [b.lane.road,b.foot,b.x,b.z,b.a,b.waited,b.path[0]])))
        stalled=window.drive.blocked?stalled+1:0
        // Give pedestrians space if they stopped against the turning car.
        // Reverse under normal collision checks, then brake before resuming.
        if(stalled===12&&!backing) backing=23
        if(backing){
          hold('KeyW',false)
          hold('KeyA',false)
          hold('KeyD',false)
          hold('KeyS',backing>6)
          hold('Space',backing<=6)
          backing--
          continue
        }
        if(stalled>480) throw Error('Drive stalled at '+[i,x,z])
        let q=points[i]
        const d=Math.hypot(q.x-x,q.z-z),last=i===points.length-1
        if(!last&&d<(i===3?3.8:5)) q=points[++i]
        const error=Math.atan2(q.x-x,z-q.z)-a
        const angle=Math.atan2(Math.sin(error),Math.cos(error))
        const control=angle-steer*(.26+v*.05)
        // Leave space for vehicles turning into the lane from a side street.
        // The ambient driver also yields once the player reaches the junction.
        const traffic=window.activity.agents.some(other=>{
          const dx=other.x-x,dz=other.z-z
          const ahead=dx*Math.sin(a)-dz*Math.cos(a)
          const side=dx*Math.cos(a)+dz*Math.sin(a)
          const crossing=side*Math.sin(other.a-a)<0&&Math.abs(Math.sin(other.a-a))>.4
          if(other.foot) return other.waited<1.5&&ahead>0&&ahead<3.6+v*v/12&&Math.abs(side)<1.38
          return ahead>0&&ahead<6+v*v/12&&
            (Math.abs(side)<2.1||crossing&&other.speed>.2&&Math.abs(side)<6)
        })
        const parked=last&&d<1.6+v*v/18
        const brake=parked||traffic
        hold('Space',brake)
        hold('KeyW',!brake&&v<(Math.abs(angle)>.28||d<13?4:8))
        hold('KeyA',control<-.018)
        hold('KeyD',control>.018)
        if(parked&&v===0) break
      }
      for(const code of held) hold(code,false)
    },(traffic||centre)&&!realtime)
    assert.equal((await saved()).progress.stage,'park')
    assert.match(await page.locator('#prompt:visible').innerText(),/E to exit/)
    await press('e')
    await ready()
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).progress.stage==='counter',profileKey)
    await shot('coffee-park')
    assert.equal(await page.locator('#journey b').innerText(),'Walk back to the café')
  }
  await driveLoop()
  const delivery=await saved()
  for(const offset of centre?[0]:[0,.6]){
    if(offset){
      // Replay the pre-payment parking checkpoint in this disposable browser.
      const edits=encode(new Map([['building/'+world.cafe.building,{kind:'facade',tint:0xe0b75e,door:1.2,offset,steps:2}]]))
      await page.evaluate(([k,s,e,v])=>{localStorage.setItem(k,s);localStorage.setItem(e,v)},[profileKey,JSON.stringify(delivery),storageKey,edits])
    }
    if(centre) await page.evaluate(()=>delete window.testHeading)
    else await reload()
    const route=await page.evaluate(()=>window.cafeRoute.map(p=>[p.x,p.z]))
    await checkCafeMap(false)
    await walk([...world.centre.fromCafe.slice(1,-1).reverse(),...route.slice(1)])
    assert.ok(await page.evaluate(()=>window.indoors))
    await prompt('Hand over coffee beans')
    await shot('coffee-counter'+offset)
    await press('e')
    await press('e')
    assert.equal(await page.locator('#balance:visible').innerText(),'€'+reward)
    assert.ok(await page.locator('#prompt').isHidden())
    await reload()
    assert.deepEqual((await saved()).progress,{stage:'free',index:0,paid:1})
    assert.equal(await page.locator('#balance:visible').innerText(),'€'+reward)
  }
  if(centre){
    assert.deepEqual(errors,[])
    console.log('New Game through the centre, pickup, driving, parking, service and paid Continue passed')
  }else{
    // A customer at the service point cannot complete through a blocked entrance.
    const counter=await saved()
    counter.progress=delivery.progress
    counter.ledger=delivery.ledger
    const approach=await page.evaluate(()=>window.cafeRoute[1])
    const edits=decode(await page.evaluate(k=>localStorage.getItem(k),storageKey))
    edits.set('prop/00000000-0000-0000-0000-000000000001',{kind:'prop',model:'bollard',heading:0,...approach})
    const blocked=encode(edits)
    await page.evaluate(([k,s,e,v])=>{localStorage.setItem(k,s);localStorage.setItem(e,v)},
      [profileKey,JSON.stringify(counter),storageKey,blocked])
    await reload()
    assert.equal(await page.evaluate(()=>window.cafeRoute),undefined)
    await checkCafeMap(true)
    assert.ok(await page.locator('#gps').isHidden())
    assert.ok(await page.locator('#prompt').isHidden())
    await press('e')
    assert.deepEqual((await saved()).progress,delivery.progress)
    assert.deepEqual((await saved()).ledger,delivery.ledger)
    assert.deepEqual(errors,[])
    console.log('Offline collection, drive, parking, café payment, edited and blocked doors and resume passed')
  }
}finally{await browser.close()}
