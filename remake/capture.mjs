import {inside} from './dist/district.js'
import {drives} from './dist/drive.js'
import {launchBrowser,parseArgs} from '../tools/capture.mjs'
import {mkdir} from 'node:fs/promises'
import {dirname,resolve} from 'node:path'
import assert from 'node:assert/strict'
const opts=parseArgs(process.argv.slice(2))
const {x,z}=opts
assert(inside(x,z),'Position outside prototype')
const out=resolve(opts.out||'../.cache/remake/view.png')
await mkdir(dirname(out),{recursive:true})
const url=new URL('./dist/index.html',import.meta.url)
const y=opts.aerial?opts.aerial/(2*Math.tan(57*Math.PI/360)):Number(process.env.CAMERA_HEIGHT||39)
assert(y<=80&&y>=1.7)
url.search=new URLSearchParams({x,z,...(process.env.WALK==='1'&&!opts.aerial?{}:{y}),heading:opts.heading,pitch:opts.aerial?-90:opts.pitch,...(opts.hud?{}:{clean:1})})
if(process.env.DRIVE){
  const route=drives[Number(process.env.DRIVE)-1]
  assert.ok(Math.hypot(x-route.x,z-route.z)<2,'Use the selected driving start')
  url.searchParams.set('drive',process.env.DRIVE)
}
if(process.env.ACTIVITY) url.searchParams.set('activity',process.env.ACTIVITY)
if(process.env.FIRST==='1') url.searchParams.set('first','1')
if(process.env.LOWER==='1') url.searchParams.set('lower','1')
if(process.env.SUNSET==='1') url.searchParams.set('sunset','1')
const browser=await launchBrowser()
try{
  const page=await browser.newPage({viewport:{width:opts.sizeWidth,height:opts.sizeHeight}})
  const errors=[]
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
  await page.goto(url.href)
  await page.waitForFunction(()=>window.ready)
  await page.waitForFunction(()=>window.stats?.cells===9)
  const initial=await page.evaluate(()=>window.stats)
  assert.equal(initial.cells,9)
  assert(initial.buildings>=0)
  await page.waitForFunction(()=>window.renderedActivity)
  if(opts.hud) await page.waitForTimeout(1200)
  await page.screenshot({path:out})
  console.log(out,initial)
  if(!initial.walking&&x===-376&&z===-27&&opts.heading===90){
    await page.keyboard.down('ShiftLeft')
    await page.keyboard.down('w')
    await page.waitForFunction(()=>window.stats.x>-280&&window.ready)
    await page.keyboard.up('w')
    await page.keyboard.up('ShiftLeft')
    await page.keyboard.press('r')
    await page.waitForFunction(()=>window.stats.x===-376&&window.ready)
    assert.deepEqual(await page.evaluate(()=>window.stats),initial)
    console.log('Crossing and reset passed')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
