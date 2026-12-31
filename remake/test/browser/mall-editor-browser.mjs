import {launchBrowser} from '../../tools/browser.mjs'
import {malls,units} from '../../dist/malls.js'
import {frame} from '../../shared/core/math.js'
import {storageKey} from '../../dist/authoring.js'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'

const captures=new URL('../../../.cache/remake',import.meta.url)

const browser=await launchBrowser()
try{
  await mkdir(captures,{recursive:true})
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720},acceptDownloads:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const url=new URL('../../dist/index.html',import.meta.url)
  const tools=page.locator('#tools')
  const field=name=>tools.getByLabel(name,{exact:true})
  const click=name=>tools.getByRole('button',{name,exact:true}).click()
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k))?.edits,storageKey)
  const {keyboard}=page
  const visit=async q=>{
    const {x,z,angle}=q
    const {site,plan}=malls.get(q.building)
    const upstairs=q.key==='store/bragashopping/1-bay'
    const start=upstairs?frame(site.x,site.z,site.angle)(plan.stairs[0][1],-15):frame(x,z,angle)(0,2.85)
    url.search=new URLSearchParams({activity:'off',first:1,x:start[0],z:start[1],
      heading:angle*180/Math.PI,pitch:7})
    await page.goto(url.href)
    await page.waitForFunction(()=>window.ready&&window.indoors&&window.stats?.walking&&window.stats.clear)
    if(upstairs){
      // Walking spawns on the ground floor. Climb backwards facing the bay,
      // then return along the west side of the opening to inspect its shutter.
      const ground=await page.evaluate(()=>window.stats.y)
      const walk=async(key,target)=>{
        await keyboard.down(key)
        try{
          await page.waitForFunction(({site,key,target})=>{
            const dx=window.stats.x-site.x,dz=window.stats.z-site.z
            const c=Math.cos(site.angle),s=Math.sin(site.angle)
            const u=dx*c+dz*s,v=dz*c-dx*s
            return key==='s'?v<=target:key==='w'?v>=target:key==='d'?u<=target:u>=target
          },{site,key,target})
        }finally{await keyboard.up(key)}
      }
      await keyboard.down('ShiftLeft')
      await walk('s',-32)
      await keyboard.up('ShiftLeft')
      await walk('d',-5.25)
      await keyboard.down('ShiftLeft')
      await walk('w',-6.2)
      await keyboard.up('ShiftLeft')
      await walk('a',q.u)
      assert.ok(Math.abs((await page.evaluate(()=>window.stats.y))-ground-plan.rise)<.01)
    }
    await keyboard.press('p')
    await field('Unit').waitFor()
    assert.equal(await field('Unit').inputValue(),q.key)
  }
  const shop=units.get('store/bragaparque/0-cex')
  await visit(shop)
  assert.equal(await field('Name').inputValue(),shop.name)
  await page.screenshot({path:fileURLToPath(new URL('mall-editor.png',captures))})
  assert.ok(await tools.getByText('Save changes').isDisabled())
  await field('Name').fill('')
  assert.ok(await tools.getByText('Save changes').isDisabled())
  // Neither P nor any movement shortcut may escape from a store name.
  await keyboard.type('Pop Shop')
  await field('Type').selectOption('Gifts')
  await field('Shopfront').fill('#825d28')
  await field('Finish').selectOption('Slats')
  await field('Display').selectOption('Open')
  await field('Frontage').selectOption('Window')
  await field('Stock').selectOption('Full')
  await click('Save changes')
  const edit={kind:'store',tenant:{name:'Pop Shop',category:'Gifts',tint:0x825d28,finish:'Slats',display:'Open',frontage:'Window',stock:'Full'}}
  assert.deepEqual(await saved(),{[shop.key]:edit})
  await click('Remove store')
  assert.deepEqual((await saved())[shop.key],{kind:'store',tenant:null})
  await click('Undo')
  assert.equal(await field('Name').inputValue(),'Pop Shop')
  await click('Redo')
  assert.equal(await field('Name').inputValue(),'')
  await click('Restore')
  assert.equal(await field('Name').inputValue(),shop.name)
  assert.deepEqual(await saved(),{})
  await click('Undo')
  await click('Undo')
  assert.deepEqual((await saved())[shop.key],edit)

  await click('Find vacant unit')
  const empty=await field('Unit').inputValue()
  assert.equal(units.get(empty).tenant,null)
  assert.ok(await tools.getByText('Add store').isDisabled())
  await field('Name').fill('Flor')
  await click('Add store')
  assert.equal((await saved())[empty].tenant.name,'Flor')
  await field('Level').selectOption('1')
  await field('Unit').selectOption('store/bragaparque/1-zara')
  assert.equal(await field('Name').inputValue(),'ZARA')
  await click('Remove store')
  const changes=await saved()
  assert.equal(Object.keys(changes).length,3)
  const download=page.waitForEvent('download')
  await click('Export edits')
  const path=await (await download).path()
  await click('Restore')
  await tools.locator('input[type=file]').setInputFiles(path)
  await page.waitForFunction(()=>document.querySelector('#tools input[type=text]')?.value==='')
  assert.deepEqual(await saved(),changes)
  await visit(shop)
  assert.equal(await field('Name').inputValue(),'Pop Shop')
  assert.equal(await field('Type').inputValue(),'Gifts')
  assert.equal(await field('Shopfront').inputValue(),'#825d28')
  assert.equal(await field('Finish').inputValue(),'Slats')
  assert.equal(await field('Display').inputValue(),'Open')
  assert.equal(await field('Frontage').inputValue(),'Window')
  assert.equal(await field('Stock').inputValue(),'Full')
  await field('Unit').selectOption(empty)
  assert.equal(await field('Name').inputValue(),'Flor')
  await click('Remove store')
  await click('Undo')
  assert.deepEqual(await saved(),changes)
  await keyboard.press('p')
  await keyboard.press('3')
  await page.waitForFunction(()=>window.ready&&window.drive?.clear&&!window.indoors)
  await keyboard.press('v')
  await page.waitForFunction(()=>window.ready&&window.indoors&&window.stats.walking)
  await keyboard.press('p')
  await field('Unit').waitFor()
  assert.equal(await field('Unit').inputValue(),shop.key)
  assert.equal(await field('Name').inputValue(),'Pop Shop')
  assert.deepEqual(await saved(),changes)

  // Closing a shop around the player must leave both the preview and draft intact.
  await keyboard.press('p')
  await keyboard.down('w')
  await page.waitForFunction(({x,z,angle})=>
    (window.stats.x-x)*Math.sin(angle)-(window.stats.z-z)*Math.cos(angle)>1,shop)
  await keyboard.up('w')
  await keyboard.press('p')
  await field('Level').selectOption('0')
  await field('Unit').selectOption(shop.key)
  await click('Remove store')
  await tools.getByText('Move clear before editing this space.').waitFor()
  assert.equal(await field('Name').inputValue(),'Pop Shop')
  assert.ok(await page.evaluate(()=>window.stats.clear))
  assert.deepEqual(await saved(),changes)
  // Open the additional shop in each centre and walk through its former shutter.
  for(const bay of units.values()){
    if(bay.tenant||bay.kiosk) continue
    await visit(bay)
    await field('Name').fill('Flor')
    await field('Type').selectOption('Gifts')
    await click('Add store')
    assert.equal((await saved())[bay.key].tenant.name,'Flor')
    await keyboard.press('p')
    await keyboard.down('w')
    await page.waitForFunction(({x,z,angle})=>
      (window.stats.x-x)*Math.sin(angle)-(window.stats.z-z)*Math.cos(angle)>1,bay)
    await keyboard.up('w')
    assert.ok(await page.evaluate(()=>window.stats.clear&&window.indoors))
  }
  assert.deepEqual(errors,[])
  console.log('Offline shop picking, store edits, history, file transfer, persistence and eviction passed')
}finally{await browser.close()}
