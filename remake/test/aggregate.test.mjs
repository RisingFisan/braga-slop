import test from 'node:test'
import assert from 'node:assert/strict'
import {DataTexture,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter,NoColorSpace,RGBAFormat,UnsignedByteType} from 'three'
import {aggregateMap} from '../dist/aggregate.js'

const map=aggregateMap(),{data,width:n}=map.image
const at=(x,y,c)=>data[4*((y%n)*n+x%n)+c]

test('one repeatable linear RGBA map holds all four terrain surfaces',()=>{
  assert.ok(map instanceof DataTexture)
  assert.equal(map.format,RGBAFormat)
  assert.equal(map.type,UnsignedByteType)
  assert.equal(map.colorSpace,NoColorSpace)
  assert.equal(map.premultiplyAlpha,false)
  assert.equal(n,512)
  assert.equal(map.image.height,n)
  assert.equal(data.byteLength,1024*1024)
  assert.equal(map.wrapS,RepeatWrapping)
  assert.equal(map.wrapT,RepeatWrapping)
  assert.equal(map.magFilter,LinearFilter)
  assert.equal(map.minFilter,LinearMipmapLinearFilter)
  assert.ok(map.generateMipmaps&&map.anisotropy>=4)
  const again=aggregateMap()
  assert.deepEqual(again.image.data,data)
  again.dispose()
})

// Average blocks in linear space as the GPU does when generating each mip.
function contrast(c,span){
  let sum=0,squares=0
  for(let y=0;y<n;y+=span) for(let x=0;x<n;x+=span){
    let area=0
    for(let i=0;i<span;i++) for(let j=0;j<span;j++) area+=at(x+i,y+j,c)
    const value=area/(255*span*span)
    sum+=value
    squares+=value*value
  }
  const count=(n/span)**2,mean=sum/count
  assert.ok(Math.abs(mean-.5)<.012)
  return Math.sqrt(squares/count-mean*mean)
}

test('each field retains its own contrast across mips and both repeat seams',()=>{
  const targets=[.14,.09,.09,.12]
  for(const [c,target] of targets.entries()){
    assert.ok(Math.abs(contrast(c,1)-target)<.012)
    assert.ok(contrast(c,8)>.045)
    let dx=0,dy=0,seamX=0,seamY=0,clipped=0
    for(let y=0;y<n;y++) for(let x=0;x<n;x++){
      const v=at(x,y,c),u=Math.abs(v-at(x+1,y,c)),w=Math.abs(v-at(x,y+1,c))
      dx+=u;dy+=w
      if(x===n-1) seamX+=u
      if(y===n-1) seamY+=w
      if(v===0||v===255) clipped++
    }
    // Wrapped neighbours should vary just as much as interior neighbours.
    assert.ok(Math.abs(seamX*n/dx-1)<.22&&Math.abs(seamY*n/dy-1)<.22)
    assert.ok(clipped<n*n*.002)
    for(let j=0;j<c;j++){
      let sum=0
      for(let k=0;k<data.length;k+=4) sum+=(data[k+c]-127.5)*(data[k+j]-127.5)
      assert.ok(Math.abs(sum)/(n*n*255**2*targets[j]*target)<.08)
    }
  }
})

test('gravel edges, sand ripples, worn earth and irregular rock fractures remain distinct',()=>{
  let pebbles=0,chips=0,along=0,across=0,cycle=0,cracks=0,mica=0
  for(let y=0;y<n;y++){
    let row=0,column=0
    for(let x=0;x<n;x++){
      if(Math.abs(at(x,y,0)-at(x+1,y,0))>60) pebbles++
      if(Math.abs(at(x,y,2)-at(x+1,y,2))>60) chips++
      const sand=at(x,y,1),rock=at(x,y,3)
      along+=Math.abs(sand-at(x+16,y,1))
      across+=Math.abs(sand-at(x,y+16,1))
      cycle+=Math.abs(sand-at(x,y+32,1))
      if(rock<65) row++
      if(at(y,x,3)<65) column++
      if(rock>195) mica++
    }
    assert.ok(Math.max(row,column)<n*.2,'a continuous joint cuts through the outcrop')
    cracks+=row
  }
  assert.ok(pebbles>n*n*.065&&chips>n*n*.005&&chips<pebbles*.25)
  assert.ok(across>1.25*along&&across>1.2*cycle)
  assert.ok(contrast(2,32)>2*contrast(1,32))
  assert.ok(cracks>n*n*.02&&mica>n*n*.01&&contrast(3,32)>.035)
})

test.after(()=>map.dispose())
