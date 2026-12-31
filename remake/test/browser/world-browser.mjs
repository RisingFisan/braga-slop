import assert from 'node:assert/strict'
import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launchBrowser} from '../../tools/browser.mjs'
import {compileWorld} from '../../world-compiler.mjs'
import {decode,encode,storageKey} from '../../dist/authoring.js'
import {world} from '../../dist/world.js'

// Exercise promotion without modifying either the user's drafts or the repository.
const dir='../.cache/remake/review-test'
mkdirSync(dir,{recursive:true})
const authored=dir+'/city.json',incoming=dir+'/export.json',root=dir+'/world'
for(const file of ['engine.js','index.html']) copyFileSync('dist/'+file,dir+'/'+file)
writeFileSync(authored,encode(new Map()))
const id='building/'+world.cafe.building
const change={kind:'facade',tint:0xe0b75e,door:1.2}
writeFileSync(incoming,encode(new Map([[id,change]])))
const base=await compileWorld({root,authored})
const reviewed=await compileWorld({root,authored,incoming})
const dirty=Object.keys(base.files).filter(k=>base.files[k]!==reviewed.files[k])
assert(dirty.length>=9&&dirty.length<=16)
assert.deepEqual(decode(readFileSync(authored,'utf8')).get(id),change)
const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  const requests=[],errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(r.url().includes('/world/cells/')) requests.push(r.url())})
  await page.goto(pathToFileURL(dir+'/index.html').href+'?activity=off&first')
  await page.waitForFunction(()=>window.ready&&window.stats?.cells===9)
  assert.equal(requests.length,9)
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),storageKey),null)
  await page.keyboard.press('i')
  await page.waitForFunction(()=>window.stats.z<-28)
  await page.keyboard.press('p')
  const door=page.getByLabel('Door width')
  assert.equal(await door.inputValue(),'1.2 m')
  await door.selectOption({label:'2.8 m'})
  await page.locator('[data-revert]').click()
  assert.equal(await door.inputValue(),'1.2 m')
  // Keep the browser profile and URL while rebuilding the isolated world.
  const routes=()=>page.evaluate(()=>window.venueRoutes)
  const before=await routes()
  const offset=page.getByLabel('Door offset')
  await offset.selectOption({label:'0.6 m'})
  const moved=await routes()
  assert.deepEqual(moved.bookshop,before.bookshop)
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  assert(Math.abs(distance(moved.cafe[2],before.cafe[2])-.6)<1e-6)
  assert.deepEqual(moved.cafe[4],before.cafe[4])
  await page.locator('[data-undo]').click()
  assert.deepEqual(await routes(),before)
  await page.locator('[data-redo]').click()
  assert.deepEqual(await routes(),moved)
  // The old approach now faces the jamb of the narrow door.
  await page.keyboard.press('p')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>window.stats.z<-30.3&&window.motion.blend<.05)
  await page.keyboard.up('w')
  assert(await page.evaluate(()=>!window.indoors&&window.stats.clear))
  const fresh=await compileWorld({root,authored,clean:true})
  assert.deepEqual(fresh.files,reviewed.files)
  assert.deepEqual(decode(readFileSync(authored,'utf8')).get(id),change)
  await page.reload()
  await page.waitForFunction(()=>window.ready&&window.stats?.cells===9)
  assert.deepEqual(await routes(),moved)
  await page.keyboard.press('i')
  await page.waitForFunction(()=>window.stats.z<-28)
  await page.keyboard.press('p')
  assert.equal(await offset.inputValue(),'0.6 m')
  await page.keyboard.press('p')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>window.venueId==='cafe'&&window.stats.clear)
  await page.keyboard.up('w')
  assert.deepEqual(errors,[])
  console.log('Offline reviewed café, draft restore and cell requests passed.',dirty.length,'affected cells')
}finally{await browser.close()}
