import {launchBrowser} from './browser.mjs'
import {mkdir,writeFile} from 'node:fs/promises'

// No in-page benchmark probe or synthetic time. Exercise separate browser
// profiles so that a first draw in one run cannot warm the next page.
const results=[]
for(const title of [true,false]){
  const browser=await launchBrowser({disableWebGPU:process.argv.includes('--fallback')})
  try{
    const page=await browser.newPage({offline:true,viewport:{width:1920,height:1080}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const url=new URL('../dist/index.html',import.meta.url)
    if(!title) url.searchParams.set('activity','standard')
    await page.goto(url.href)
    await page.waitForFunction(()=>window.ready&&window.stats?.walking&&window.stats.clear&&window.stats.cells===9,null,{timeout:60000})
    const ready=await page.evaluate(()=>performance.now())
    if(title) await page.click('#newGame')
    const result=await page.evaluate(async()=>{
      const start=performance.now(),{x,z}=window.stats
      let previous=start,firstMove,maxGap=0,clear=true
      const keys=['ShiftLeft','KeyW']
      for(const code of keys) dispatchEvent(new KeyboardEvent('keydown',{code}))
      while(previous-start<4000){
        await new Promise(resolve=>requestAnimationFrame(resolve))
        const now=performance.now()
        if(firstMove===undefined&&Math.hypot(window.stats.x-x,window.stats.z-z)>.01) firstMove=now
        maxGap=Math.max(maxGap,now-previous)
        previous=now
        clear&&=window.stats.clear&&window.stats.cells===9
      }
      for(const code of keys) dispatchEvent(new KeyboardEvent('keyup',{code}))
      return {backend:window.backend,start,firstMove,maxGap,clear,reached:window.stats.x>=-345,
        distance:Math.hypot(window.stats.x-x,window.stats.z-z)}
    })
    results.push({title,ready,...result,errors})
    if(!result.reached||!result.clear||result.maxGap>100||errors.length) process.exitCode=1
  }finally{await browser.close()}
}
await mkdir('../.cache/remake',{recursive:true})
const name=process.argv.includes('--fallback')?'fallback':'default'
await writeFile('../.cache/remake/first-move-'+name+'.json',JSON.stringify(results,null,2))
console.log(results)
