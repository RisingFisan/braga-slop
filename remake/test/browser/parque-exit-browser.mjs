// Offline check for Braga Parque's upper north exit (original edge 9).
//
// Approach edge 9 from Rua Padre Roberto Maciel. The shops narrow the
// route to the food court between h3 and McDonald’s.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {launchBrowser} from '../../tools/browser.mjs'
import {malls} from '../../dist/malls.js'
import {columns,north,step,west} from '../../dist/terrain.js'
import {walkPoints} from '../../tools/walk-controls.mjs'

const webgl=process.env.MALL_BACKEND==='webgl'
const captures=new URL('../../../.cache/remake',import.meta.url)
await mkdir(captures,{recursive:true})

const mall=[...malls.values()].find(({site})=>site.id==='bragaparque')
assert.ok(mall,'Missing Braga Parque mall')
const {site,plan}=mall
const cs=Math.cos(site.angle),sn=Math.sin(site.angle),[du,dv]=plan.origin
const angle=site.angle+plan.rotation
const local=(u,v)=>[
  site.x+cs*du-sn*dv+u*Math.cos(angle)-v*Math.sin(angle),
  site.z+sn*du+cs*dv+u*Math.sin(angle)+v*Math.cos(angle)
]
const heading=Math.atan2(Math.sin(angle+Math.PI),Math.cos(angle+Math.PI))

// Tune these local plan points if the exterior landing moves.
const START={u:62,v:-207}       // pavement north of edge 9
const DOOR_IN={u:62,v:-190}     // clear upper gallery beyond the doorway
const SHIFT={u:63.5,v:-184}     // east of the H3/McDonald's corridor centre
const COURT={u:63.5,v:-165}     // food court aisle between table rows 61 and 74

const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  page.setDefaultTimeout(30000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
  const {keyboard}=page
  const stats=()=>page.evaluate(()=>window.stats)
  const shot=name=>page.screenshot({
    path:fileURLToPath(new URL('parque-exit-'+name+'.png',captures))
  })
  const [sx,sz]=local(START.u,START.v)
  const url=new URL('../../dist/index.html',import.meta.url)
  url.search=new URLSearchParams({
    play:1,...(webgl?{backend:'webgl'}:{}),activity:'off',x:sx,z:sz,heading:heading*180/Math.PI,pitch:-4,first:1
  })
  await page.goto(url.href)
  await page.waitForFunction(()=>window.ready&&window.stats?.walking&&
    !window.indoors&&window.stats.cells===9)
  if(webgl) assert.equal(await page.evaluate(()=>window.backend),'webgl2')

  const gradeAt=(x,z)=>page.evaluate(({x,z,west,north,step,columns})=>{
    const grid=window.fixture.grid,rows=grid.length/columns
    const u=Math.max(0,Math.min(columns-1,(x-west)/step))
    const v=Math.max(0,Math.min(rows-1,(z-north)/step))
    const i=Math.min(columns-2,Math.floor(u)),j=Math.min(rows-2,Math.floor(v))
    const a=u-i,b=v-j,k=i+j*columns
    const sample=index=>grid instanceof Int32Array?grid[index]/1000:grid[index]
    return sample(k)*(1-Math.max(a,b))+sample(k+columns+1)*Math.min(a,b)+
      (a>b?sample(k+1)*(a-b):sample(k+columns)*(b-a))
  },{x,z,west,north,step,columns})
  const eye=1.7
  const upper=await gradeAt(site.x,site.z)+plan.sill+plan.rise
  const outsideGround=await gradeAt(sx,sz)

  await page.evaluate(heading=>{
    window.testHeading=heading
    window.obstructed=0
    window.maxStep=0
    let previous
    function sample(){
      if(window.ready&&window.stats?.walking){
        if(!window.stats.clear||window.stats.cells!==9) window.obstructed++
        if(previous!==undefined)
          window.maxStep=Math.max(window.maxStep,Math.abs(window.stats.y-previous))
        previous=window.stats.y
      }else previous=undefined
      requestAnimationFrame(sample)
    }
    sample()
  },heading)

  async function walk(points,label){
    try{
      await walkPoints(page,points.map(([u,v])=>local(u,v)))
      await page.waitForFunction(()=>window.ready&&window.stats.walking&&window.stats.clear)
    }catch(error){
      console.error('Walking to',label,'stopped at',await stats())
      throw error
    }
  }
  async function evict(indoors){
    const before=await stats()
    const venue=await page.evaluate(()=>window.venueId??null)
    await keyboard.press('2')
    await page.waitForFunction(([x,z])=>window.ready&&window.drive?.clear&&!window.indoors&&
      Math.hypot(window.stats.x-x,window.stats.z-z)>500,[before.x,before.z])
    await keyboard.press('v')
    await page.waitForFunction(({indoors,venue})=>window.ready&&
      window.indoors===indoors&&window.stats.walking&&window.stats.cells===9&&
      (window.venueId??null)===venue,{indoors,venue})
    assert.deepEqual(await stats(),before)
    assert.equal(await page.evaluate(()=>window.indoors),indoors)
  }

  const start=await stats()
  assert.equal(start.walking,true)
  assert.ok(start.clear)
  assert.ok(Math.abs(start.y-(outsideGround+eye))<.4,
    'Start height '+start.y+' differs from outside grade '+outsideGround)
  assert.equal(await page.evaluate(()=>window.indoors),false)
  await shot('outside')

  await walk([[DOOR_IN.u,DOOR_IN.v]],'doorway')
  const inside=await stats()
  assert.equal(await page.evaluate(()=>window.indoors),true)
  assert.equal(await page.evaluate(()=>window.venueId),'bragaparque')
  assert.equal(await page.locator('header b').innerText(),'Braga Parque')
  assert.ok(Math.abs(inside.y-(upper+eye))<.04,
    'Inside height '+inside.y+' differs from upper floor '+upper)
  await shot('inside')

  await walk([[SHIFT.u,SHIFT.v],[COURT.u,COURT.v]],'food court')
  const court=await stats()
  assert.equal(await page.evaluate(()=>window.indoors&&window.venueId==='bragaparque'),true)
  assert.ok(Math.abs(court.y-(upper+eye))<.04,
    'Food court height '+court.y+' differs from upper floor '+upper)
  await shot('foodcourt')

  await evict(true)
  assert.equal(await page.evaluate(()=>window.venueId),'bragaparque')

  await walk([[SHIFT.u,SHIFT.v],[DOOR_IN.u,DOOR_IN.v]],'return to doorway')
  await shot('return')
  await walk([[START.u,START.v]],'return outside')
  assert.equal(await page.evaluate(()=>window.indoors),false)
  const outside=await stats()
  assert.ok(Math.abs(outside.y-(outsideGround+eye))<.4,
    'Return height '+outside.y+' differs from outside grade '+outsideGround)
  assert.ok(Math.hypot(outside.x-start.x,outside.z-start.z)<.65)

  await evict(false)
  await walk([[DOOR_IN.u,DOOR_IN.v],[SHIFT.u,SHIFT.v],[COURT.u,COURT.v]],'two-way return')
  const again=await stats()
  assert.equal(await page.evaluate(()=>window.indoors&&window.venueId==='bragaparque'),true)
  assert.ok(Math.abs(again.y-(upper+eye))<.04)
  assert.ok(Math.hypot(again.x-court.x,again.z-court.z)<.65)

  const obstructed=await page.evaluate(()=>window.obstructed)
  const maxStep=await page.evaluate(()=>window.maxStep)
  assert.equal(obstructed,0)
  assert.ok(maxStep<.55,'Changed height by '+maxStep+' m in one walking frame')
  assert.deepEqual(errors,[])
  console.log('Braga Parque upper north exit entry, food court, drive 2 eviction, two-way return and captures passed',
    {start,inside,court,outside,again,maxStep})
}finally{await browser.close()}
