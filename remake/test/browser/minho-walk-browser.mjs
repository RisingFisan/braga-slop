import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {launchBrowser} from '../../tools/browser.mjs'
import {A,drop,walks,xy} from '../../../src/world/sites/minhocenter.js'

// Keep the original runs parallel to the façade. Walk off centre to clear
// the divider and the canopy support at the second entrance.
const EXTERIOR_V=5.7
const WIDTH=4
const LANE=1
const LANE_V=EXTERIOR_V+LANE
const LANDING=2
const DEPTH=drop-.1
assert.equal(walks.length,2)
assert.deepEqual(walks.map(walk=>walk.hand),[1,-1])
for(const walk of walks) assert.ok(Math.abs(Math.abs(walk.base-walk.top)-22)<1e-9)
assert.equal(WIDTH,4)

const webgl=process.env.MALL_BACKEND==='webgl'
const captures=new URL('../../../.cache/remake',import.meta.url)
await mkdir(captures,{recursive:true})
const [siteX,siteZ]=xy(0,0)
const c=Math.cos(A),s=Math.sin(A)

function leg(walk,direction){
  const descending=direction===walk.hand
  const from=descending?walk.top:walk.base
  const to=descending?walk.base:walk.top
  return {
    descending,
    direction,
    startU:from-direction*LANDING,
    endU:to+direction*LANDING,
    startLower:!descending,
    endLower:descending,
    heading:(A+direction*Math.PI/2)*180/Math.PI
  }
}

const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  page.setDefaultTimeout(30000)
  page.setDefaultNavigationTimeout(30000)
  const {keyboard}=page
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{if(message.type()==='error') errors.push(message.text())})
  const stats=()=>page.evaluate(()=>window.stats)
  const url=new URL('../../dist/index.html',import.meta.url)

  async function shot(name){
    await page.screenshot({path:fileURLToPath(new URL(name+'.png',captures))})
  }

  async function visit(run){
    const [x,z]=xy(run.startU,LANE_V)
    const params={play:1,...(webgl?{backend:'webgl'}:{}),activity:'off',x,z,heading:run.heading,pitch:-6}
    if(run.startLower) params.lower=1
    url.search=new URLSearchParams(params)
    await page.goto(url.href)
    await page.waitForFunction(lower=>window.ready&&window.stats?.walking&&window.lower===lower,run.startLower)
    if(webgl) assert.equal(await page.evaluate(()=>window.backend),'webgl2')
    await page.evaluate(({x,z,c,s,laneV})=>{
      window.minhoU=()=>((window.stats.x-x)*c+(window.stats.z-z)*s)
      window.minhoV=()=>((window.stats.z-z)*c-(window.stats.x-x)*s)
      window.minhoMaxStep=0
      window.minhoMaxLane=0
      let previous
      function sample(){
        if(window.ready&&window.stats?.walking){
          if(previous!==undefined) window.minhoMaxStep=Math.max(window.minhoMaxStep,Math.abs(window.stats.y-previous))
          previous=window.stats.y
          window.minhoMaxLane=Math.max(window.minhoMaxLane,Math.abs(window.minhoV()-laneV))
        }else previous=undefined
        requestAnimationFrame(sample)
      }
      sample()
    },{x:siteX,z:siteZ,c,s,laneV:LANE_V})
    const start=await stats()
    const at=await page.evaluate(()=>({u:window.minhoU(),v:window.minhoV(),lower:window.lower}))
    assert.equal(at.lower,run.startLower)
    assert.ok(start.walking&&start.clear,'start landing not clear')
    assert.ok(Math.abs(at.u-run.startU)<.05,`start u ${at.u} expected ${run.startU}`)
    assert.ok(Math.abs(at.v-LANE_V)<.05,`start v ${at.v} expected ${LANE_V}`)
    return start
  }

  async function evict(label){
    const before=await stats()
    const lower=await page.evaluate(()=>window.lower)
    // Drive 2 is Rua do Caires, far outside Minho's streaming window.
    await keyboard.press('2')
    await page.waitForFunction(([x,z])=>window.ready&&window.drive?.clear&&
      Math.hypot(window.stats.x-x,window.stats.z-z)>500,[before.x,before.z])
    await keyboard.press('v')
    await page.waitForFunction(({x,z,lower})=>window.ready&&!window.drive&&window.stats?.walking&&
      window.stats.cells===9&&window.lower===lower&&
      Math.hypot(window.stats.x-x,window.stats.z-z)<.01,{x:before.x,z:before.z,lower})
    assert.deepEqual(await stats(),before,`${label} stats changed after streaming eviction`)
    assert.equal(await page.evaluate(()=>window.lower),lower,`${label} lower changed after streaming eviction`)
  }

  async function travel(run,label){
    await keyboard.down('ShiftLeft')
    await keyboard.down('w')
    try{
      await page.waitForFunction(({direction,endU})=>window.ready&&window.stats?.walking&&
        (direction>0?window.minhoU()>=endU:window.minhoU()<=endU),run)
    }catch(error){
      console.error(label,{stats:await stats(),at:await page.evaluate(()=>({u:window.minhoU?.(),v:window.minhoV?.(),lower:window.lower}))})
      throw error
    }finally{
      await keyboard.up('w')
      await keyboard.up('ShiftLeft')
    }
    await page.waitForTimeout(150)
    const end=await stats()
    const at=await page.evaluate(()=>({u:window.minhoU(),v:window.minhoV(),lower:window.lower,
      maxStep:window.minhoMaxStep,maxLane:window.minhoMaxLane}))
    assert.equal(at.lower,run.endLower,label+' lower flag at landing')
    assert.ok(end.walking&&end.clear,label+' landing not clear')
    assert.ok(Math.abs(at.v-LANE_V)<.05,`${label} ended off the 1 m lane at v=${at.v}`)
    assert.ok(run.direction>0?at.u>=run.endU-.001:at.u<=run.endU+.001,`${label} stopped short at u=${at.u}`)
    assert.ok(at.maxStep<.36,`${label} changed height by ${at.maxStep} m in one walking frame`)
    assert.ok(at.maxLane<.12,`${label} drifted ${at.maxLane} m off the 1 m lane`)
    return end
  }

  for(const [index,walk] of walks.entries()){
    for(const [name,direction] of [['down',walk.hand],['up',-walk.hand]]){
      const run=leg(walk,direction)
      const label=`Minho escalator ${index} ${name}`
      const start=await visit(run)
      await shot(`minho-walk-${index}-${name}-start`)
      await evict(label)
      const end=await travel(run,label)
      const upper=run.descending?start:end
      const lower=run.descending?end:start
      assert.ok(Math.abs((upper.y-lower.y)-DEPTH)<.2,
        `${label} landing height ${upper.y-lower.y} m, expected ${DEPTH} m`)
      await shot(`minho-walk-${index}-${name}-landing`)
      console.log(`${label} passed`,{top:upper.y,bottom:lower.y,difference:upper.y-lower.y})
    }
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
}
