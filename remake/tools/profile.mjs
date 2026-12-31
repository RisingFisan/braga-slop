import {launchBrowser} from './browser.mjs'
import {installProbe} from './profile-page.mjs'
import {report} from './profile-report.mjs'
import {cpus,totalmem,platform,release} from 'node:os'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {parseArgs} from 'node:util'
import {gzipSync} from 'node:zlib'

const {values}=parseArgs({options:{
  sizes:{type:'string',default:'1080,1440'},runs:{type:'string',default:'3'},
  activity:{type:'string',default:'standard'},out:{type:'string',default:'../.cache/remake/profile'},
  backend:{type:'string',default:'webgpu'},
  vsync:{type:'boolean'},sunset:{type:'boolean'},post:{type:'boolean'},nopost:{type:'boolean'}
}})
const sizes=values.sizes.split(',').map(Number),runs=Number(values.runs)
if(!sizes.every(n=>[720,1080,1440].includes(n))||!Number.isInteger(runs)||runs<1||
    !['standard','busy','stress','off','quiet'].includes(values.activity)||
    !['webgpu','webgl','fallback'].includes(values.backend)) throw Error('Invalid benchmark options')
const expectedBackend=values.backend==='webgpu'?'webgpu':'webgl2'
const url=new URL('../dist/index.html',import.meta.url)
const html=await readFile(url)
const assets={}
for(const name of ['engine.js','world/manifest.js']){
  const bytes=await readFile(new URL(name,url))
  assets[name]={bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}
}
url.searchParams.set('activity',values.activity)
if(values.sunset) url.searchParams.set('sunset','1')
if(values.backend==='webgl') url.searchParams.set('backend','webgl')
if(values.post&&!values.nopost) url.searchParams.set('post','1')
else if(values.nopost) url.searchParams.set('post','0')
const extraArgs=['--enable-precise-memory-info']
if(!values.vsync) extraArgs.push('--disable-frame-rate-limit','--disable-gpu-vsync')
const launch=()=>launchBrowser({args:extraArgs,disableWebGPU:values.backend==='fallback'})

for(const height of sizes){
  const folder=resolve(values.out,String(height))
  await mkdir(folder,{recursive:true})
  const meta={date:new Date().toISOString(),os:platform()+' '+release(),cpu:cpus()[0]?.model,ram:totalmem(),
    assets,htmlBytes:html.length,sha256:createHash('sha256').update(html).digest('hex'),
    runs,activity:values.activity,sunset:!!values.sunset,requestedBackend:values.backend,args:extraArgs,starts:[],errors:[]}
  const save=()=>writeFile(resolve(folder,'meta.json'),JSON.stringify(meta,null,2))
  const viewport={width:height*16/9,height}
  // Fresh browser processes with temporary profiles. OS disk caches stay warm.
  for(let n=1;n<=3;n++){
    const browser=await launch()
    try{
      const page=await browser.newPage({offline:true,viewport})
      page.on('pageerror',e=>meta.errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error')meta.errors.push(m.text())})
      await page.addInitScript(installProbe)
      await page.goto(url.href)
      await page.waitForFunction(()=>window.probe.boot)
      const {boot,device}=await page.evaluate(()=>({boot:probe.boot,device:probe.device}))
      if(device.backend!==expectedBackend)
        throw Error(`Expected ${expectedBackend} backend, got ${device.backend}`)
      if(device.size[0]!==viewport.width||device.size[1]!==viewport.height)
        throw Error('Unexpected drawing buffer '+device.size.join('x'))
      meta.browser=browser.version()
      meta.device=device
      meta.starts.push(boot)
      console.log(height,'launch',n,Math.round(boot.ms),'ms',n===1?`${device.backend} · ${device.gpu}`:'')
      if(n!==3) continue
      const cdp=await page.context().newCDPSession(page)
      for(let i=0;i<=runs;i++){
        const lap=await page.evaluate(()=>window.probe.lap())
        lap.heap=await cdp.send('Runtime.getHeapUsage')
        await cdp.send('HeapProfiler.collectGarbage')
        lap.retained=await cdp.send('Runtime.getHeapUsage')
        await writeFile(resolve(folder,'lap-'+i+'.json.gz'),gzipSync(JSON.stringify(lap)))
        console.log(height,i?'lap '+i:'warm-up',lap.frames.length,'frames',lap.jobs.length,'cells',
          lap.legs.map(l=>l.name+' '+l.distance.toFixed(1)+(l.reached?'':'!')).join(' '),
          'retained MiB',(lap.retained.usedSize/1048576).toFixed(1))
        await save()
        if(meta.errors.length) throw Error(meta.errors.join('\n'))
      }
    }finally{await browser.close();await save()}
  }
  const checks=await report(folder)
  if(!checks.coverage||!checks.firstMovement) process.exitCode=1
}
