import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {LinearFilter,LinearMipmapLinearFilter,NoColorSpace,RepeatWrapping} from 'three'
import {meadowMap} from '../dist/meadow.js'

const map=meadowMap()
const {data,width,height}=map.image
after(()=>map.dispose())

test('meadow tiles regenerate independently with linear, mipmapped sampling',()=>{
  assert.ok(map.isDataTexture)
  assert.deepEqual([width,height,data.length],[512,512,512*512*4])
  assert.ok(data instanceof Uint8Array)
  assert.equal(map.colorSpace,NoColorSpace)
  assert.equal(map.wrapS,RepeatWrapping)
  assert.equal(map.wrapT,RepeatWrapping)
  assert.equal(map.magFilter,LinearFilter)
  assert.equal(map.minFilter,LinearMipmapLinearFilter)
  assert.ok(map.generateMipmaps&&map.anisotropy>1)
  const next=meadowMap()
  assert.notEqual(next.image.data.buffer,data.buffer)
  const other=next.image.data
  assert.ok(data.every((value,i)=>value===other[i]))
  next.dispose()
})

// Average blocks like a mip level, then measure contrast and adjacent
// differences. A tiled image should have ordinary gradients across each wrap.
function measure(channel,block=1){
  const n=width/block,values=new Float64Array(n*n)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    values[Math.floor(y/block)*n+Math.floor(x/block)]+=data[4*(y*width+x)+channel]/(block*block)
  }
  let sum=0,squares=0,dx=0,dy=0,wrapX=0,wrapY=0
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const v=values[y*n+x]
    sum+=v
    squares+=v*v
    const horizontal=(v-values[y*n+(x+1)%n])**2,vertical=(v-values[((y+1)%n)*n+x])**2
    dx+=horizontal
    dy+=vertical
    if(x===n-1) wrapX+=horizontal
    if(y===n-1) wrapY+=vertical
  }
  const mean=sum/values.length
  return {mean,spread:Math.sqrt(squares/values.length-mean*mean),step:Math.sqrt((dx+dy)/2)/n,
    seams:[Math.sqrt(wrapX*n/dx),Math.sqrt(wrapY*n/dy)]}
}

const channels=[0,1,2,3].map(c=>measure(c))

test('meadow keeps fine relief, neutral albedo, clumps and smooth weathering at distinct scales',()=>{
  const [relief,light,hue,weather]=channels
  for(const {mean} of [light,hue,weather]) assert.ok(Math.abs(mean-128)<2)
  assert.ok(relief.step>12&&relief.step<35)
  assert.ok(light.spread/128>=.16&&light.spread/128<=.22)
  const distant=measure(1,16)
  assert.ok(distant.spread>5&&distant.spread<light.spread*.6)
  assert.ok(hue.spread>12&&hue.spread<32)
  assert.ok(weather.step<2&&weather.spread>18&&measure(3,16).spread>weather.spread*.9)
})

test('all meadow channels cross both tile seams smoothly, including after minification',()=>{
  for(const block of [1,8])for(let c=0;c<4;c++){
    const level=block===1?channels[c]:measure(c,block)
    // At 8x the edge has just 64 samples, so allow more variation.
    const tolerance=block===1 ? .17 : .35
    for(const ratio of level.seams){
      assert.ok(Math.abs(ratio-1)<tolerance,`channel ${c}, block ${block}, seam ratio ${ratio}`)
    }
  }
})
