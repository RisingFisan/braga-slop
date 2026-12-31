import assert from 'node:assert/strict'
import {launchBrowser} from '../../tools/browser.mjs'

async function verifySession({label,query='',disableWebGPU=false,hideNavigatorGpu=false,expectedBackend}){
  const browser=await launchBrowser({disableWebGPU})
  try{
    const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
    const errors=[],sectors=[]
    // Local file URLs have no Resource Timing entries in Chromium.
    page.on('request',req=>{if(req.url().includes('/world/sky-')) sectors.push(req.url())})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    if(hideNavigatorGpu){
      await page.addInitScript(()=>{
        Object.defineProperty(navigator,'gpu',{value:undefined,configurable:true})
      })
    }
    const url=new URL('../../dist/index.html',import.meta.url)
    url.search=new URLSearchParams({activity:'off',...Object.fromEntries(new URLSearchParams(query))})
    await page.goto(url.href)
    await page.waitForFunction(()=>window.ready&&window.renderedActivity&&window.stats?.cells===9)
    const packages=await page.evaluate(()=>({
      compact:window.fixture.grid instanceof Int32Array,
      total:Object.keys(window.fixture.packages.sectors).length,
      roads:window.fixture.overview.length
    }))
    assert.ok(packages.compact&&packages.roads>0)
    assert.ok(sectors.length>0&&sectors.length<packages.total,'expected a local subset of skyline sectors')
    assert.equal(new Set(sectors).size,sectors.length,'sector requests should be shared')
    const marks=await page.evaluate(()=>performance.getEntriesByType('mark').map(e=>e.name))
    assert.deepEqual(marks.filter(m=>['city-prepare','city-prepared','city-submitted','city-presented'].includes(m)),
      ['city-prepare','city-prepared','city-submitted','city-presented'])
    const state=await page.evaluate(()=>({backend:window.backend,stats:window.stats,graphics:window.graphics}))
    assert.equal(state.backend,expectedBackend,`${label}: expected ${expectedBackend}, got ${state.backend}`)
    assert.ok(state.stats.walking&&state.stats.clear&&state.stats.buildings>0)
    if(query.includes('ao=1')&&query.includes('bloom=0')) assert.equal(state.graphics.ao,true)
    if(query.includes('ao=1')&&query.includes('bloom=0')) assert.equal(state.graphics.bloom,false)
    if(query.includes('ao=0')&&query.includes('bloom=1')) assert.equal(state.graphics.ao,false)
    if(query.includes('ao=0')&&query.includes('bloom=1')) assert.equal(state.graphics.bloom,true)
    // Exercise lighting toggle and inspector raycast picking on this backend.
    await page.keyboard.press('l')
    await page.waitForFunction(()=>document.querySelector('#activity')?.textContent.includes('Sunset'))
    await page.keyboard.press('l')
    await page.keyboard.press('i')
    await page.waitForFunction(()=>window.stats.z<-28)
    await page.keyboard.press('p')
    await page.getByLabel('Door width').waitFor()
    await page.keyboard.press('p')
    assert.deepEqual(errors,[])
    console.log(label,'passed',{backend:state.backend,buildings:state.stats.buildings,ao:state.graphics.ao,bloom:state.graphics.bloom})
  }finally{await browser.close()}
}

await verifySession({label:'WebGPU default',expectedBackend:'webgpu'})
await verifySession({label:'WebGPU with post-processing (?post=1)',query:'post=1',expectedBackend:'webgpu'})
await verifySession({label:'WebGPU with AO only (?ao=1&bloom=0)',query:'ao=1&bloom=0',expectedBackend:'webgpu'})
await verifySession({label:'WebGPU with bloom only (?ao=0&bloom=1)',query:'ao=0&bloom=1',expectedBackend:'webgpu'})
await verifySession({label:'Forced WebGL 2 (?backend=webgl)',query:'backend=webgl',expectedBackend:'webgl2'})
await verifySession({label:'No WebGPU adapter fallback',disableWebGPU:true,expectedBackend:'webgl2'})
await verifySession({label:'No navigator.gpu fallback',hideNavigatorGpu:true,expectedBackend:'webgl2'})
