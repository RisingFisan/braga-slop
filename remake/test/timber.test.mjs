import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {LinearFilter,LinearMipmapLinearFilter,LinearSRGBColorSpace,RepeatWrapping} from 'three'
import {timberMap} from '../dist/timber.js'

const map=timberMap(),{width:n,data}=map.image
after(()=>map.dispose())

test('timber regenerates the same linear, repeating packed texture',t=>{
  assert.equal(n,512)
  assert.equal(map.image.height,n)
  assert.equal(data.length,n*n*4)
  assert.equal(map.colorSpace,LinearSRGBColorSpace)
  assert.equal(map.wrapS,RepeatWrapping)
  assert.equal(map.wrapT,RepeatWrapping)
  assert.equal(map.magFilter,LinearFilter)
  assert.equal(map.minFilter,LinearMipmapLinearFilter)
  assert.ok(map.generateMipmaps)
  const next=timberMap()
  t.after(()=>next.dispose())
  assert.deepEqual(next.image.data,data)
})

test('timber has dark, rough pores and warmer raised highlights around a neutral base',()=>{
  let sum=0,squares=0,warmth=0,pores=0,highlights=0
  for(let k=0;k<data.length;k+=4){
    const r=data[k],g=data[k+1],b=data[k+2],a=data[k+3]
    sum+=g
    squares+=g*g
    warmth+=a
    assert.ok(b>=127&&b<=218)
    if(g<64&&r<100&&b>185) pores++
    if(g>176&&r>140&&b<160&&a>135) highlights++
  }
  const mean=sum/(n*n),contrast=Math.sqrt(squares/(n*n)-mean*mean)/128
  assert.ok(Math.abs(mean-128)<3&&Math.abs(warmth/(n*n)-128)<3)
  assert.ok(contrast>=.16&&contrast<=.22,`albedo contrast ${contrast}`)
  assert.ok(pores>n*n*.002&&highlights>n*n*.002)
})

test('fibres run along V and both repeat edges behave like ordinary neighbouring texels',()=>{
  for(let c=0;c<4;c++){
    let across=0,along=0,seamU=0,seamV=0
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const k=4*(y*n+x)+c
      const du=Math.abs(data[k]-data[x?k-4:k+4*(n-1)])
      const dv=Math.abs(data[k]-data[y?k-4*n:k+4*n*(n-1)])
      across+=du
      along+=dv
      if(!x) seamU+=du
      if(!y) seamV+=dv
    }
    const channel='RGBA'[c]
    assert.ok(across>2*along,`${channel} grain direction`)
    assert.ok(seamU*n<1.6*across,`${channel} seam in U`)
    assert.ok(seamV*n<1.6*along,`${channel} seam in V`)
  }
})

test('grain still varies along narrow slats after filtering to 4.4 cm squares',()=>{
  // The repeat is twice as tall as it is wide, so average 16 × 8 texels.
  let change=0
  for(let x=0;x<n;x+=16){
    let previous=0
    for(let y=0;y<n;y+=8){
      let sum=0
      for(let j=y;j<y+8;j++)for(let i=x;i<x+16;i++) sum+=data[4*(j*n+i)+1]
      if(y) change+=Math.abs(sum/128-previous)
      previous=sum/128
    }
  }
  assert.ok(change/(n/16*(n/8-1))>2)
})
