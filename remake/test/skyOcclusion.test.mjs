import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {rect} from '../shared/core/math.js'
import {uniform} from 'three/tsl'
import {bakeSkyAO} from '../compiler/sky-ao.mjs'
import {plazaLightmapSources} from '../compiler/plaza-lightmap.mjs'
import {createSkyAO,plazaBounceNode,samplePlazaBounce,skyOcclusionNode,unpackSkyAO} from '../dist/skyOcclusion.js'
import {world as manifest} from '../dist/world.js'

test('bakeSkyAO occludes a narrow street canyon while leaving an open plaza clear and preserves high elevations',()=>{
  const width=64,height=64,minY=-170,maxY=400
  const dx=(4896-(-4896))/width
  const dz=(7104-(-5376))/height
  // Two tall walls framing a canyon around x=0, z=0 on high ground (y=360m).
  const westWall=rect(-dx*1.5,0,dx*1.2,dz*6,0)
  const eastWall=rect(dx*1.5,0,dx*1.2,dz*6,0)
  const makeBuilding=(id,ring,h)=>({
    id,height:h,rings:[ring],
    minX:Math.min(...ring.filter((_,i)=>i%2===0)),
    maxX:Math.max(...ring.filter((_,i)=>i%2===0)),
    minZ:Math.min(...ring.filter((_,i)=>i%2===1)),
    maxZ:Math.max(...ring.filter((_,i)=>i%2===1)),
  })
  const world={
    allBuildings:[makeBuilding(1,westWall,300),makeBuilding(2,eastWall,300)],
    height:(x)=>x>2000?360:120
  }
  const spec=bakeSkyAO(world,null,{width,height,minY,maxY,plazas:[],monuments:[]})
  assert.equal(spec.width,width)
  assert.equal(spec.height,height)
  assert.equal(spec.minY,minY)
  assert.equal(spec.maxY,maxY)
  assert.equal(spec.channels,4)
  const planar=new Uint8Array(gunzipSync(Buffer.from(spec.data,'base64')))
  assert.equal(planar.length,width*height*4)
  const interleaved=new Uint8Array(width*height*4)
  unpackSkyAO(planar,interleaved)
  for(let i=0;i<width*height;i++){
    assert.equal(interleaved[i*4],planar[i])
    assert.equal(interleaved[i*4+1],planar[width*height+i])
    assert.equal(interleaved[i*4+2],planar[width*height*2+i])
    assert.equal(interleaved[i*4+3],planar[width*height*3+i])
  }
  const ix=Math.floor((0-spec.west)/dx)
  const iz=Math.floor((0-spec.north)/dz)
  const canyonIdx=(iz*width+ix)*4
  const plazaIdx=((iz+20)*width+(ix+20))*4
  assert.ok(interleaved[canyonIdx]>interleaved[plazaIdx],'Expected canyon AO > open plaza AO')
  assert.ok(interleaved[canyonIdx]>0,'Expected non-zero canyon occlusion')
  assert.equal(interleaved[plazaIdx],0,'Expected clear open plaza')
  const encodedY=interleaved[canyonIdx+1]
  const decodedY=minY+(encodedY/255)*(maxY-minY)
  assert.ok(Math.abs(decodedY-120)<4,'Expected ground height round-trip within quantization')

  // Legacy 2-plane RG buffer unpacks cleanly with zeroed B/A channels.
  const legacy=new Uint8Array(width*height*2)
  legacy[0]=120;legacy[width*height]=200
  const fromLegacy=new Uint8Array(width*height*4).fill(99)
  unpackSkyAO(legacy,fromLegacy)
  assert.deepEqual([...fromLegacy.slice(0,4)],[120,200,0,0])
})

test('bakeSkyAO packs open plaza bounce (B), monument uplight (A) and valid groundY (G) without buildings',()=>{
  const width=64,height=64,minY=-170,maxY=400
  const dx=(4896-(-4896))/width
  const dz=(7104-(-5376))/height
  const world={allBuildings:[],height:()=>145}
  const spec=bakeSkyAO(world,null,{
    width,height,minY,maxY,
    plazas:[{x:0,z:0,radius:400,strength:.9}],
    monuments:[{x:1500,z:1500,radius:350,strength:.95}]
  })
  const planar=new Uint8Array(gunzipSync(Buffer.from(spec.data,'base64')))
  const rgba=new Uint8Array(width*height*4)
  unpackSkyAO(planar,rgba)
  const sample=(x,z)=>{
    const ix=Math.floor((x-spec.west)/dx)
    const iz=Math.floor((z-spec.north)/dz)
    const o=(iz*width+ix)*4
    return [rgba[o],rgba[o+1],rgba[o+2],rgba[o+3]]
  }
  const [pR,pG,pB,pA]=sample(0,0)
  assert.equal(pR,0,'open square has zero horizon occlusion')
  assert.ok(pB>150,`expected strong plaza bounce in B channel, got ${pB}`)
  assert.equal(pA,0)
  assert.ok(Math.abs(minY+(pG/255)*(maxY-minY)-145)<4,'open plaza must store valid groundY in G channel')
  const [mR,mG,mB,mA]=sample(1500,1500)
  assert.equal(mR,0)
  assert.equal(mB,0)
  assert.ok(mA>150,`expected strong monument uplight in A channel, got ${mA}`)
  assert.ok(Math.abs(minY+(mG/255)*(maxY-minY)-145)<4,'monument must store valid groundY in G channel')
  assert.deepEqual(sample(-3500,-3500),[0,0,0,0],'unlit distant terrain stays zero')

  const sources=plazaLightmapSources(manifest)
  assert.ok(sources.plazas.length>=25,'expected plaza sources from manifest')
  assert.ok(sources.monuments.length>=25,'expected monument sources from manifest')
})

test('bakeSkyAO preserves high elevation values up to 388m without clamping',()=>{
  const width=32,height=32,minY=-170,maxY=400
  const dx=(4896-(-4896))/width
  const dz=(7104-(-5376))/height
  const wall=rect(dx*1.5,0,dx*1.2,dz*4,0)
  const world={
    allBuildings:[{
      id:1,height:350,rings:[wall],
      minX:Math.min(...wall.filter((_,i)=>i%2===0)),
      maxX:Math.max(...wall.filter((_,i)=>i%2===0)),
      minZ:Math.min(...wall.filter((_,i)=>i%2===1)),
      maxZ:Math.max(...wall.filter((_,i)=>i%2===1)),
    }],
    height:()=>388
  }
  const spec=bakeSkyAO(world,null,{width,height,minY,maxY,plazas:[],monuments:[]})
  const planar=new Uint8Array(gunzipSync(Buffer.from(spec.data,'base64')))
  const interleaved=new Uint8Array(width*height*4)
  unpackSkyAO(planar,interleaved)
  const ix=Math.floor((0-spec.west)/dx)
  const iz=Math.floor((0-spec.north)/dz)
  const idx=(iz*width+ix)*4
  assert.ok(interleaved[idx]>0)
  assert.ok(interleaved[idx+1]<255,'High ground elevation should not clamp at 255')
  const decodedY=minY+(interleaved[idx+1]/255)*(maxY-minY)
  assert.ok(Math.abs(decodedY-388)<4)
})

test('createSkyAO, skyOcclusionNode and plazaBounceNode share a single RGBA texture',async()=>{
  const width=16,height=16
  const spec=bakeSkyAO({allBuildings:[],height:()=>0},null,{width,height,plazas:[],monuments:[]})
  const skyAO=createSkyAO(spec)
  assert.ok(skyAO)
  await skyAO.ready
  assert.equal(skyAO.texture.image.width,width)
  assert.equal(skyAO.texture.image.height,height)
  assert.equal(skyAO.texture.image.data.length,width*height*4)
  const node=skyOcclusionNode(skyAO,{offset:1.8,strength:.48})
  let sawTexture=false
  node.traverse(n=>{if(n.isTextureNode&&n.value===skyAO.texture) sawTexture=true})
  assert.ok(sawTexture,'Expected skyOcclusionNode to sample skyAO.texture')
  const sampled=samplePlazaBounce(skyAO,{offset:1.8,plazaStrength:.24,uplightStrength:.34})
  const sampleTextures=new Set()
  sampled.traverse(n=>{if(n.isTextureNode) sampleTextures.add(n.value)})
  assert.equal(sampleTextures.size,1)
  assert.ok(sampleTextures.has(skyAO.texture),'Expected samplePlazaBounce to reuse skyAO.texture')
  const bounce=plazaBounceNode(skyAO,uniform(1),{offset:1.8,plazaStrength:.24,uplightStrength:.34})
  assert.ok(bounce&&bounce.isNode,'Expected plazaBounceNode to build a TSL node')
  assert.ok(bounce.isShaderCallNodeInternal,'Expected plazaBounceNode to wrap sampling in a TSL Fn')
  assert.match(bounce.shaderNode.jsFunc.toString(),/samplePlazaBounce\(skyAO/,'Expected plazaBounceNode to delegate to samplePlazaBounce')
  assert.equal(createSkyAO(undefined),undefined)
  skyAO.texture.dispose()
})
