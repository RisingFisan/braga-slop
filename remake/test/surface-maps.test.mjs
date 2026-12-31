import test from 'node:test'
import assert from 'node:assert/strict'
import {DataTexture} from 'three'
import {finishMaps,streetMaps,packMaps,unpackMaps} from '../dist/surfaceMaps.js'

for(const make of [streetMaps,finishMaps]){
  test(make.name+' transfers every pixel and preserves all renderer settings',()=>{
    const originals=make(),expected=make()
    const {packet,transfer}=packMaps(originals)
    const received=unpackMaps(structuredClone(packet,{transfer}))
    assert.deepEqual(Object.keys(received),Object.keys(expected))
    for(const [name,map] of Object.entries(received)){
      assert.ok(map instanceof DataTexture&&map.version>0,name)
      assert.equal(originals[name].image.data.byteLength,0)
      assert.deepEqual(map.image,expected[name].image,name)
      for(const field of ['format','colorSpace','wrapS','wrapT','magFilter','minFilter','anisotropy','generateMipmaps','type','flipY'])
        assert.equal(map[field],expected[name][field],name+' '+field)
    }
  })
}
