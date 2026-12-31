import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {launchBrowser} from '../../tools/browser.mjs'
import {start} from '../../dist/drive.js'

const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{if(message.type()==='error') errors.push(message.text())})
  const url=new URL('../../dist/index.html',import.meta.url)
  // Walk up to the driver's side at Praça Municipal.
  url.search=new URLSearchParams({activity:'off',heading:start.a*180/Math.PI,
    x:start.x-2.8*Math.cos(start.a),z:start.z-2.8*Math.sin(start.a)})
  await page.goto(url.href)
  const key=page.keyboard
  const stats=()=>page.evaluate(()=>window.stats)
  const entrance=()=>page.waitForFunction(()=>window.ready&&window.stats?.walking&&window.stats.clear&&
    document.querySelector('output').textContent.includes('Enter Ria'))
  await page.waitForFunction(()=>window.ready&&window.stats?.walking)
  await key.press('e')
  await page.waitForFunction(()=>document.querySelector('output').textContent.includes('side door'))
  await key.down('d')
  await entrance()
  await key.up('d')
  await key.press('e')
  await page.waitForFunction(()=>window.drive?.clear)
  assert.equal((await stats()).x,start.x)
  await key.down('w')
  await page.waitForFunction(()=>window.drive.speed>3)
  await key.press('e')
  await page.waitForFunction(()=>document.querySelector('output').textContent.includes('stop before'))
  await page.waitForFunction(()=>window.ready&&window.stats.x>-285)
  await key.up('w')
  await key.down('Space')
  await page.waitForFunction(()=>window.drive.speed===0&&window.ready)
  await key.up('Space')
  const parked=await stats()
  await key.press('e')
  await entrance()
  const exit=await stats()
  const distance=p=>Math.hypot(p.x-parked.x,p.z-parked.z)
  assert.ok(distance(exit)>1.4&&distance(exit)<2)
  await page.screenshot({path:fileURLToPath(new URL('../../../.cache/remake/parked.png',import.meta.url))})
  await key.press('m')
  assert.ok(await page.locator('aside strong').isVisible())
  await key.press('m')
  // A distant test drive evicts the square. Returning must restore the
  // parking position, car collision and on-foot interaction together.
  await key.press('3')
  await page.waitForFunction(()=>window.ready&&window.drive?.clear&&window.stats.x>500)
  await key.press('v')
  await entrance()
  assert.equal((await stats()).x,exit.x)
  await key.down('s')
  await page.waitForFunction(x=>window.stats.x<x-3,exit.x)
  await key.up('s')
  await key.press('e')
  await page.waitForFunction(()=>document.querySelector('output').textContent.includes('side door'))
  assert.ok((await stats()).walking)
  await key.down('w')
  await entrance()
  await key.up('w')
  await key.press('e')
  await page.waitForFunction(()=>window.drive?.clear)
  assert.equal(distance(await stats()),0)
  assert.equal(await page.evaluate(()=>window.drive.speed),0)
  assert.deepEqual(errors,[])
  console.log('Offline walk, board, drive across seam, stop, exit, walk away and reboard passed')
}finally{await browser.close()}
