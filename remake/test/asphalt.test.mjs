import test from 'node:test'
import assert from 'node:assert/strict'
import {LinearFilter,LinearMipmapLinearFilter,NoColorSpace,RepeatWrapping,RGBAFormat,RGFormat,SRGBColorSpace} from 'three'
import {asphalt} from '../dist/asphalt.js'

for(const cycle of [false,true]){
  const name=cycle?'cycle track asphalt':'road asphalt'
  test(name+' bakes deterministically with packed RG height and roughness',t=>{
    const {map,bumpMap,roughnessMap}=asphalt(cycle),again=asphalt(cycle)
    t.after(()=>{for(const tex of [map,bumpMap,again.map,again.bumpMap]) tex.dispose()})
    assert.equal(bumpMap,roughnessMap)
    assert.equal(map.colorSpace,SRGBColorSpace)
    assert.equal(map.format,RGBAFormat)
    assert.equal(bumpMap.colorSpace,NoColorSpace)
    assert.equal(bumpMap.format,RGFormat)
    for(const [tex,copy] of [[map,again.map],[bumpMap,again.bumpMap]]){
      assert.equal(tex.image.width,512)
      assert.equal(tex.image.height,512)
      assert.equal(tex.wrapS,RepeatWrapping)
      assert.equal(tex.wrapT,RepeatWrapping)
      assert.equal(tex.magFilter,LinearFilter)
      assert.equal(tex.minFilter,LinearMipmapLinearFilter)
      assert.ok(tex.generateMipmaps&&tex.anisotropy>=4&&tex.version>0)
      assert.ok(Buffer.from(tex.image.data.buffer).equals(copy.image.data))
    }
  })

  test(name+' tiles seamlessly and has calibrated tone, height and roughness variation',t=>{
    const {map,bumpMap}=asphalt(cycle)
    t.after(()=>{map.dispose();bumpMap.dispose()})
    const rgb=map.image.data,rg=bumpMap.image.data,n=map.image.width
    for(const [step,line] of [[1,n],[n,1]]){
      for(const [data,stride,channel] of [[rgb,4,0],[rg,2,0],[rg,2,1]]){
        let seam=0,inside=0
        for(let i=0;i<n;i++) for(let j=0;j<n;j++){
          const k=i*line+j*step,prev=j?k-step:k+(n-1)*step
          const diff=Math.abs(data[k*stride+channel]-data[prev*stride+channel])
          if(j) inside+=diff
          else seam+=diff
        }
        assert.ok(seam<1.6*inside/(n-1),'visible seam along stride '+step+' channel '+channel)
      }
    }
    let sumR=0,sumH=0,sumH2=0,sumRough=0,sumRough2=0
    const total=n*n
    for(let i=0;i<total;i++){
      const r=rgb[4*i],h=rg[2*i],rough=rg[2*i+1]
      sumR+=r
      sumH+=h;sumH2+=h*h
      sumRough+=rough;sumRough2+=rough*rough
    }
    const meanR=sumR/total
    const varH=sumH2/total-(sumH/total)**2
    const varRough=sumRough2/total-(sumRough/total)**2
    if(!cycle) assert.ok(meanR>=90&&meanR<=115,'mean road asphalt red out of calibration: '+meanR)
    else assert.ok(meanR>145,'cycle track should keep warm red tone: '+meanR)
    assert.ok(varH>100,'expected measurable height variance, got '+varH)
    assert.ok(varRough>25,'expected measurable roughness variance, got '+varRough)
  })
}
