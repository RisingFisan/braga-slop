import assert from 'node:assert/strict'
import {launchBrowser} from '../../tools/browser.mjs'
import {walkPoints} from '../../tools/walk-controls.mjs'
import {world} from '../../dist/world.js'
import {profileKey} from '../../dist/delivery.js'

const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.addInitScript(()=>{
    const request=window.requestAnimationFrame.bind(window)
    let last=-1,clock=performance.now()
    window.requestAnimationFrame=callback=>request(now=>{
      if(now!==last){last=now;clock+=50}
      callback(clock)
    })
  })
  const press=key=>page.keyboard.press(key)
  const shot=name=>page.screenshot({path:'../.cache/remake/roam-'+name+'.png'})
  const walk=async(points,name)=>{
    await walkPoints(page,points)
    await page.waitForFunction(()=>window.ready&&window.stats.walking&&window.stats.clear)
    assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).progress.stage,profileKey),'free')
    if(name){
      assert.ok(await page.locator('#gps').isHidden())
      await shot(name)
      console.log(name,await page.locator('#streetName').textContent())
    }
  }
  await page.goto(new URL('../../dist/index.html',import.meta.url).href)
  await page.waitForFunction(()=>window.ready&&window.stats?.walking)
  await page.click('#newGame')
  for(let i=0;i<3;i++) await press('t')
  assert.equal(await page.evaluate(()=>window.activity.level),'off')
  const {walk:axis,fromAvenue,fromCafe}=world.centre
  await walk(axis.slice(0,2),'arco')
  assert.match(await page.locator('#streetName:visible').innerText(),/Dom Diogo de Sousa/)
  for(const width of [1280,1024,390]){
    await page.setViewportSize({width,height:720})
    const [street,map,clock,objective]=await Promise.all(
      ['#location','#mini','#clock','#journey'].map(id=>page.locator(id).boundingBox()))
    assert.ok(street.y+street.height<=map.y&&street.x===map.x&&street.width===map.width)
    assert.equal(objective,null)
    assert.equal(map.width,clock.width)
    assert.equal(map.width,width===390?212:216)
    assert.ok((await page.locator('#north').boundingBox()).width<=18)
    assert.equal(await page.locator('#mini').evaluate(el=>getComputedStyle(el).borderBottomWidth),'0px')
    if(width<=1024){
      if(width>720) assert.ok(clock.x+clock.width<width/2)
      else assert.equal(clock.x+clock.width/2,width/2)
      await shot('hud-'+width)
    }
  }
  await page.setViewportSize({width:1280,height:720})
  await walk(axis.slice(2,5),'se')
  assert.equal(await page.locator('#placeName:visible').innerText(),'Sé de Braga')
  assert.equal(await page.locator('#placeName').evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)')
  await walk(axis.slice(5,18),'republica')
  assert.equal(await page.locator('#placeName:visible').innerText(),'Praça da República')
  // Double back to the main street before leaving it for Praça Municipal.
  await walk(axis.slice(8,17).reverse(),'west')
  await walk(fromAvenue.slice(9),'municipal')
  await press('m')
  await page.selectOption('#placeCategory','venue')
  await page.getByRole('searchbox').fill('cafe')
  await shot('venues')
  await page.click('#setPin')
  const gps=page.locator('#gps:visible span')
  assert.equal(await gps.innerText(),'Café')
  // Walk away from the waypoint, then approach from a different junction.
  await walk(fromAvenue.slice(8,-1).reverse())
  assert.equal(await gps.innerText(),'Café')
  await walk([...axis.slice(2,8).reverse(),fromCafe[0]])
  const door=await page.evaluate(()=>window.cafeRoute.slice(1,4).map(({x,z})=>[x,z]))
  await walk(door,'cafe')
  assert.ok(await page.locator('#streetName').isHidden())
  assert.deepEqual(errors,[])
  console.log('Offline centre free roam and café detour passed')
}finally{await browser.close()}
