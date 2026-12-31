import assert from 'node:assert/strict'
import {launchBrowser} from '../../tools/browser.mjs'
import {captureOptions} from '../../tools/capture-options.mjs'
import {world} from '../../dist/world.js'

const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:800,height:450}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    const request=window.requestAnimationFrame.bind(window)
    let last=-1,clock=performance.now()
    window.requestAnimationFrame=callback=>request(now=>{
      if(now!==last){last=now;clock+=50}
      callback(clock)
    })
  })
  const url=new URL('../../dist/index.html',import.meta.url)
  url.search=new URLSearchParams({car:'234,-192.1,266.26',activity:'off',post:0,play:1})
  await page.goto(url.href)
  await page.waitForFunction(()=>window.ready&&window.drive?.clear)
  const {bore,exit}=world.centralTunnel
  const states=await page.evaluate(async points=>{
    const held=new Set(),states=[]
    const hold=(code,on)=>{
      if(held.has(code)===on) return
      window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))
      if(on) held.add(code)
      else held.delete(code)
    }
    let i=0,stalled=0
    for(let n=0;n<3600;n++){
      await new Promise(resolve=>requestAnimationFrame(resolve))
      const {x,z,clear,cells}=window.stats,{speed:v,a,steer,blocked}=window.drive
      if(states.at(-1)!==window.lower) states.push(window.lower)
      stalled=blocked?stalled+1:0
      if(!clear||!window.drive.clear||stalled>8) throw Error('Tunnel blocked at '+[i,x,z,a,window.lower])
      const [u,w]=points[i],d=Math.hypot(u-x,w-z)
      if(d<3.8){
        if(++i===points.length){
          for(const code of held) hold(code,false)
          if(cells!==9) throw Error('Missing exit cells')
          return states
        }
        continue
      }
      const error=Math.atan2(u-x,z-w)-a
      const angle=Math.atan2(Math.sin(error),Math.cos(error))
      const control=angle-steer*(.26+v*.05)
      const slow=i<5&&d<19
      hold('Space',slow&&v>4.5)
      hold('KeyW',v<(slow?4:11))
      hold('KeyA',control<-.018)
      hold('KeyD',control>.018)
    }
    throw Error('Tunnel drive timed out at '+i)
  },[...bore,exit,[314,194]])
  assert.deepEqual(states,[false,true,false])
  console.log('Avenida Central descent, covered bend and Liberdade exit passed')
  // Revisit the same section by day and at night. Decode a real frame
  // so a disconnected material or a WebGL fallback cannot pass on geometry alone.
  await page.setViewportSize({width:1280,height:720})
  for(const night of [false,true]){
    const {params}=captureOptions(['--preset','central-night'])
    if(night) params.set('backend','webgl')
    else params.delete('night')
    url.search=params
    await page.goto(url.href)
    await page.waitForFunction(()=>window.ready&&window.lower&&window.renderedActivity)
    const frame=await page.screenshot()
    const sample=await page.evaluate(async data=>{
      const image=new Image()
      image.src='data:image/png;base64,'+data
      await image.decode()
      const canvas=document.createElement('canvas')
      canvas.width=1280
      canvas.height=720
      const ctx=canvas.getContext('2d')
      ctx.drawImage(image,0,0)
      const rgb=ctx.getImageData(0,0,1280,720).data
      let warm=0,road=0,left=0,right=0
      for(let y=0;y<720;y++) for(let x=0;x<1280;x++){
        const i=(1280*y+x)*4,r=rgb[i],g=rgb[i+1],b=rgb[i+2]
        if(y<240&&r>220&&g>195&&r>b+8) warm++
        if(y>540&&x>350&&x<930&&g>26&&g<140) road++
        if(y>300&&y<420&&g>165&&g>r+35&&g>b+15){
          if(x<640) left++
          else right++
        }
      }
      return {warm,road,left,right,backend:window.backend}
    },frame.toString('base64'))
    console.log(night?'night':'day',sample)
    if(night) assert.equal(sample.backend,'webgl2')
    assert.ok(sample.warm>250&&sample.left>10&&sample.right>10&&sample.road>70000,
      'Expected warm panels, green markers on each wall and visible asphalt')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
