import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {launchBrowser} from '../../tools/browser.mjs'
import {malls} from '../../dist/malls.js'

const captures=new URL('../../../.cache/remake/presets',import.meta.url)
const webgl=process.env.MALL_BACKEND==='webgl'
await mkdir(captures,{recursive:true})
const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  const {keyboard}=page,errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
  const stats=()=>page.evaluate(()=>window.stats)
  async function walk(distance,axis='depth'){
    const forward=await page.evaluate(([d,axis])=>window[axis]()<d,[distance,axis])
    const key=axis==='depth'?(forward?'w':'s'):(forward?'d':'a')
    await keyboard.down('ShiftLeft')
    await keyboard.down(key)
    try{
      await page.waitForFunction(([d,axis,forward])=>window.ready&&window.stats.walking&&
        (forward?window[axis]()>=d:window[axis]()<=d),[distance,axis,forward])
    }catch(error){
      console.error('Walking to',axis,distance,'from',await stats())
      throw error
    }finally{
      await keyboard.up(key)
      await keyboard.up('ShiftLeft')
    }
  }
  async function evict(){
    const before=await stats()
    // Drive 3 is less than 500 m from Avenida Central. Drive 2 clears
    // the streaming window of all four shopping centres.
    await keyboard.press('2')
    await page.waitForFunction(([x,z])=>window.ready&&window.drive?.clear&&!window.indoors&&
      Math.hypot(window.stats.x-x,window.stats.z-z)>500,[before.x,before.z])
    await keyboard.press('v')
    await page.waitForFunction(()=>window.ready&&window.indoors&&window.stats.walking)
    assert.deepEqual(await stats(),before)
  }
  for(const {site,plan,name} of malls.values()){
    if(process.env.MALL_ID&&site.id!==process.env.MALL_ID) continue
    const {id,angle}=site,c=Math.cos(angle),s=Math.sin(angle)
    const capture=stage=>page.screenshot({path:fileURLToPath(new URL(id+'-'+stage+(webgl?'-gl':'')+'.png',captures))})
    // At Braga Parque line up with the first staircase through the left door.
    const central=id==='bragashopping'
    const stairs=central||id==='bragaparque'?plan.stairs[0]:undefined
    // Approach the centre of one lane, clear of the paired bank's divider.
    const offset=central?stairs[1]:stairs?stairs[2]+stairs[5]/4:0
    const url=new URL('../../dist/index.html',import.meta.url)
    url.search=new URLSearchParams({play:1,activity:'off',x:site.x+offset*c-7*s,z:site.z+offset*s+7*c,
      heading:angle*180/Math.PI,pitch:-4,...(webgl?{backend:'webgl'}:{})})
    await page.goto(url.href)
    await page.waitForFunction(()=>window.ready&&window.stats?.walking&&!window.indoors)
    if(webgl) assert.equal(await page.evaluate(()=>window.backend),'webgl2')
    await page.evaluate(({x,z,c,s})=>{
      window.depth=()=>(window.stats.x-x)*s-(window.stats.z-z)*c
      window.across=()=>(window.stats.x-x)*c+(window.stats.z-z)*s
      window.obstructed=0
      window.maxStep=0
      let previous
      function sample(){
        if(window.ready&&window.stats.walking){
          if(!window.stats.clear||!window.view.clear||window.stats.cells!==9) window.obstructed++
          if(previous!==undefined) window.maxStep=Math.max(window.maxStep,Math.abs(window.stats.y-previous))
          previous=window.stats.y
        }else previous=undefined
        requestAnimationFrame(sample)
      }
      sample()
    },{x:site.x,z:site.z,c,s})
    await capture('door')
    await walk(12)
    assert.equal(await page.evaluate(()=>window.venueId),id)
    assert.equal(await page.locator('header b').innerText(),name)
    const ground=await stats()
    await capture('inside')
    await evict()
    await walk(-3)
    assert.equal(await page.evaluate(()=>window.indoors),false)
    await walk(12)
    assert.equal(await page.evaluate(()=>window.venueId),id)
    if(id==='nova'){
      // The first two runs at the rotunda form a switchback. Follow both
      // flights and reverse the route without changing the camera heading.
      const [lower,upper]=plan.stairs,[du,dv]=plan.origin
      const west=du+lower[1]-2,east=du+lower[3]+1.6
      await walk(west,'across')
      await walk(-dv-lower[2])
      await walk(east,'across')
      assert.ok(Math.abs((await stats()).y-ground.y-plan.rise)<.01)
      await walk(-dv-upper[2])
      await walk(west,'across')
      assert.ok(Math.abs((await stats()).y-ground.y-2*plan.rise)<.01)
      await capture('upper')
      await walk(east,'across')
      await walk(-dv-lower[2])
      await walk(west,'across')
      assert.ok(Math.abs((await stats()).y-ground.y)<.01)
      await walk(12)
      await walk(0,'across')
    }else if(stairs){
      await walk((central?-stairs[4]:stairs[3])+2)
      const upper=await stats()
      assert.ok(Math.abs(upper.y-ground.y-plan.rise)<.01)
      await capture('upper')
      await evict()
      await walk(12)
      assert.ok(Math.abs((await stats()).y-ground.y)<.01)
      if(central){
        // Walk from the front stair past the café and around the island
        // to the rear market. Keep the same heading for the return trip.
        const trip=[['across',2.4],['depth',35],['across',-1.6],['depth',68],
          ['across',-4.8],['depth',128],['across',-23],['depth',136]]
        for(const [axis,target] of trip) await walk(target,axis)
        assert.ok(Math.abs((await stats()).y-ground.y)<.01)
        await capture('market')
        await evict()
        // Climb at the rear, cross the upper arcade and descend in the west wing.
        await walk(128)
        await walk(-5,'across')
        await walk(150)
        assert.ok(Math.abs((await stats()).y-ground.y-plan.rise)<.01)
        await capture('rear-upper')
        await walk(-8,'across')
        await walk(85.5)
        await walk(-51,'across')
        await walk(59)
        assert.ok(Math.abs((await stats()).y-ground.y)<.01)
        for(const [axis,target] of [['across',-48],['depth',77],['across',-51],['depth',86],['across',-5],['depth',68],
          ['across',-1.6],['depth',35],['across',2.4],['depth',12]]) await walk(target,axis)
      }
    }
    await walk(-3)
    assert.equal(await page.evaluate(()=>window.indoors),false)
    assert.equal(await page.evaluate(()=>window.obstructed),0)
    const maxStep=await page.evaluate(()=>window.maxStep)
    assert.ok(maxStep<.36,name+' changed height by '+maxStep+' m in one walking frame')
    assert.deepEqual(errors,[])
    console.log(name,await page.evaluate(()=>window.backend),'entry, eviction, return and exit passed')
  }
}finally{await browser.close()}
