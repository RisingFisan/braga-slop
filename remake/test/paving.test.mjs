import test from 'node:test'
import assert from 'node:assert/strict'
import {LinearFilter,LinearMipmapLinearFilter,NoColorSpace,RepeatWrapping,RGBAFormat,RGFormat,SRGBColorSpace} from 'three'
import {paving} from '../dist/paving.js'

for(const calcada of [false,true]){
  const name=calcada?'calçada':'granite flags'
  test(name+' bake offline with repeatable colour, height and roughness',t=>{
    const {map,bumpMap,roughnessMap}=paving(calcada),again=paving(calcada)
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

  test(name+' keep stone scale, recessed joints and variation across the four-metre repeat',t=>{
    const {map,bumpMap}=paving(calcada)
    t.after(()=>{map.dispose();bumpMap.dispose()})
    const rgb=map.image.data,rg=bumpMap.image.data,n=map.image.width
    // Measure both wrapping edges. A border strip or discontinuous noise
    // would cause a jump larger than normal variation between neighbours.
    for(const [step,line] of [[1,n],[n,1]]){
      let joints=0
      for(const [data,stride,channel] of [[rgb,4,1],[rg,2,0],[rg,2,1]]){
        let seam=0,inside=0
        for(let i=0;i<n;i++) for(let j=0;j<n;j++){
          const k=i*line+j*step,prev=j?k-step:k+(n-1)*step
          const a=data[k*stride+channel],b=data[prev*stride+channel]
          if(j) inside+=Math.abs(a-b)
          else seam+=Math.abs(a-b)
          if(channel===0&&a<120&&b>=120) joints++
        }
        assert.ok(seam<1.6*inside/(n-1),'visible seam along stride '+step)
      }
      const count=joints/n
      assert.ok(calcada?count>25&&count<41:count>6&&count<14,'joint count '+count)
    }
    // Check contrast at a coarser mip as well as on individual stones.
    const mip=new Float64Array((n/16)**2)
    let pits=0,faces=0,dark=0,rough=0,smooth=0,red=0,blue=0,jointTone=0,faceTone=0
    for(let i=0;i<n*n;i++){
      const h=rg[2*i],r=rg[2*i+1],g=rgb[4*i+1]
      red+=rgb[4*i];blue+=rgb[4*i+2]
      mip[Math.floor(i/(16*n))*n/16+Math.floor(i%n/16)]+=g/256
      if(h<90){pits++;rough+=r;jointTone+=g}
      if(h>180){faces++;smooth+=r;faceTone+=g;if(g<160) dark++}
    }
    const mean=mip.reduce((sum,x)=>sum+x,0)/mip.length
    const variance=mip.reduce((sum,x)=>sum+(x-mean)**2,0)/mip.length
    assert.ok(mean>180&&mean<200&&red/(n*n)>mean&&blue/(n*n)<mean)
    assert.ok(variance>16,'paving disappears with distance')
    assert.ok(faceTone/faces>jointTone/pits+35,'albedo must follow the recessed joints')
    assert.ok(rough/pits>smooth/faces+25,'joints must be rougher than worn faces')
    assert.ok(calcada?dark/faces>.035&&dark/faces<.15:dark/faces<.02)
  })
}
