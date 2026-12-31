import {launchBrowser} from '../../tools/browser.mjs'
import assert from 'node:assert/strict'
const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
  const url=new URL('../../dist/index.html?activity=off',import.meta.url)
  if(process.argv.includes('--webgl')) url.searchParams.set('backend','webgl')
  await page.goto(url.href)
  await page.waitForFunction(()=>window.ready&&window.stats)
  await page.keyboard.press('Escape')
  await page.click('#waitChange')
  await page.click('#waitHour')
  await page.click('#play')
  const capture=async name=>{
    await page.waitForFunction(()=>window.ready&&window.stats&&document.querySelector('#activity').textContent.includes('Night'))
    await page.waitForTimeout(350)
    const png=await page.screenshot({path:'../.cache/remake/night-'+name+'.png'})
    // Inspect the actual frame, excluding the clock, objective and map.
    const result=await page.evaluate(async ({name,data})=>{
      const bitmap=await createImageBitmap(await (await fetch('data:image/png;base64,'+data)).blob())
      const ctx=new OffscreenCanvas(bitmap.width,bitmap.height).getContext('2d')
      ctx.drawImage(bitmap,0,0)
      bitmap.close()
      function count(x,y,w,h,test){
        const pixels=ctx.getImageData(x,y,w,h).data
        let hits=0
        for(let i=0;i<pixels.length;i+=4) if(test(pixels[i],pixels[i+1],pixels[i+2])) hits++
        return hits
      }
      const warm=(r,g,b)=>r>130&&g>65&&r>b+50
      const bright=(r,g,b)=>r>210&&g>180&&b>120
      return name==='street'?
        {fixtures:count(600,210,90,100,bright),pool:count(460,490,170,70,warm)}:
        {fixtures:count(340,165,600,75,bright),pool:count(340,240,600,140,warm)}
    },{name,data:png.toString('base64')})
    console.log(name,result)
    assert.ok(result.fixtures>100&&result.pool>3000,'Missing night lighting at '+name)
    assert.deepEqual(errors,[])
  }
  await page.keyboard.press('i')
  await capture('cafe')
  await page.keyboard.press('b')
  await capture('bookshop')
  url.searchParams.set('x','-384')
  url.searchParams.set('z','-60')
  url.searchParams.set('heading','196')
  url.searchParams.set('pitch','4')
  url.searchParams.set('first','1')
  await page.goto(url.href)
  await capture('street')
}finally{await browser.close()}
