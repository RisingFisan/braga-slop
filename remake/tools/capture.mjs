import {captureOptions,presets} from './capture-options.mjs'
import {launchBrowser} from './browser.mjs'
import {mkdir,readFile} from 'node:fs/promises'
import {decode,encode,storageKey} from '../dist/authoring.js'
import {dirname,resolve} from 'node:path'
import assert from 'node:assert/strict'
const args=process.argv.slice(2)
if(args.includes('--list')){
  console.log(Object.keys(presets).join('\n'))
  process.exit(0)
}
const {opts,params,name,edits}=captureOptions(args)
const {x,z}=opts
const out=resolve(opts.out)
await mkdir(dirname(out),{recursive:true})
const url=new URL('../dist/index.html',import.meta.url)
url.search=params
const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:opts.sizeWidth,height:opts.sizeHeight}})
  const errors=[]
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
  if(edits){
    const data=encode(decode(await readFile(edits,'utf8')))
    await page.addInitScript(([key,value])=>localStorage.setItem(key,value),[storageKey,data])
  }
  await page.goto(url.href)
  await page.waitForFunction(()=>window.ready)
  await page.waitForFunction(()=>window.stats?.cells===9)
  const {stats:initial,backend}=await page.evaluate(()=>({stats:window.stats,backend:window.backend}))
  assert.equal(initial.cells,9)
  assert(initial.buildings>=0)
  if(params.get('backend')==='webgl') assert.equal(backend,'webgl2')
  await page.waitForFunction(()=>window.renderedActivity)
  if(name&&!params.has('y')) assert(initial.walking&&initial.clear,'Blocked walking preset')
  if(['tunnel','central-bend','central-night','central-ramp'].includes(name)) assert(await page.evaluate(()=>window.lower))
  if(name==='drive') assert(await page.evaluate(()=>window.drive?.clear))
  if(name==='cafe-room') assert(await page.evaluate(()=>window.indoors))
  if(opts.hud) await page.waitForTimeout(1200)
  await page.screenshot({path:out})
  console.log(out,backend,initial)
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
