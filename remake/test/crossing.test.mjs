import test from 'node:test'
import assert from 'node:assert/strict'
import {groundMesh,sampleGrid,grade} from '../dist/terrain.js'
import {along,across,below,site,drop,half,span,end,lowered,openings,rails,retaining} from '../dist/crossing.js'
import {Walls} from '../dist/walk.js'
import {Scene} from 'three'
import {backdrop} from '../dist/backdrop.js'

const grid=sampleGrid((x,z)=>Math.sin(x*.02)+Math.cos(z*.02))
const inLower=(s,t,was)=>{const p=site(s,t);return below(p.x,p.z,was)}
test('approaches lead under the deck and crossing at surface level stays above it',()=>{
  for(const sign of [-1,1]){
    let lower=false
    for(let i=-end-3;i<=end+3;i++){
      const s=i*sign,p=site(s,.2)
      lower=inLower(s,.2,lower)
      if(Math.abs(s)<end-.1) assert.ok(lower)
      if(Math.abs(s)>end+.1) assert.ok(!lower)
      if(Math.abs(s)<=span) assert.ok(Math.abs(lowered(p.x,p.z)-drop)<1e-6)
    }
  }
  for(let i=-12;i<=12;i++) assert.ok(!inLower(0,i,false))
  assert.ok(!inLower(40,half+1,true))
  const upper=new Walls(rails),lower=new Walls(retaining)
  for(const sign of [-1,1]){
    assert.ok(!upper.clear(site(sign*(span+.1),0)))
    assert.ok(lower.clear(site(sign*(span+.1),0)))
    assert.ok(upper.clear(site(0,half*sign)))
    assert.ok(!lower.clear(site(0,half*sign)))
  }
})

test('two ramps remove exactly their plan area and leave the original grade on every cut vertex',()=>{
  const area={left:720,right:870,top:60,bottom:156}
  const ground=groundMesh(grid,area)
  const triangles=openings(grid,ground.positions,ground.indices)
  let surface=0
  for(let i=0;i<triangles.length;i+=9){
    const [x,y,z,u,h,v,a,b,c]=triangles.slice(i,i+9)
    assert.equal(y,grade(grid,x,z))
    assert.equal(h,grade(grid,u,v))
    assert.equal(b,grade(grid,a,c))
    const cx=(x+u+a)/3,cz=(z+v+c)/3
    const s=Math.abs(along(cx,cz)),t=Math.abs(across(cx,cz))
    assert.ok(s<=span+1e-6||s>=end-1e-6||t>=half-1e-6)
    surface+=Math.abs((u-x)*(c-z)-(v-z)*(a-x))/2
  }
  const expected=(area.right-area.left)*(area.bottom-area.top)-4*(end-span)*half
  assert.ok(Math.abs(surface-expected)<1e-5)
})

test('coarse cells reuse their mesh across detail handoffs and release it beyond camera range',()=>{
  const scene=new Scene()
  const update=backdrop(scene,{'0,0':{ground:[0,0,0,0],blocks:[]},'10,0':{ground:[0,0,0,0],blocks:[]}},grid)
  const at=key=>update(new Map([[key,{}]]),new Set())
  const find=key=>scene.children.find(m=>m.userData.skyline===key)
  assert.ok(!find('0,0')&&!find('10,0'))
  at('1,0')
  const tile=find('0,0')
  assert.ok(tile.visible&&!find('10,0'))
  at('0,0')
  assert.ok(!tile.visible)
  at('1,0')
  assert.ok(tile.visible&&find('0,0')===tile)
  assert.ok(tile.geometry.getAttribute('position').array.every(Number.isFinite))
  const retired=[]
  for(const item of [tile,tile.geometry,tile.material]) item.addEventListener('dispose',()=>retired.push(item))
  at('8,0')
  assert.ok(!find('0,0')&&find('10,0').visible)
  assert.equal(retired.length,2)
  assert.ok(retired.includes(tile)&&retired.includes(tile.geometry))
  at('1,0')
  const back=find('0,0')
  assert.ok(back.visible&&back!==tile&&!find('10,0'))
  assert.deepEqual(back.geometry.getAttribute('position').array,tile.geometry.getAttribute('position').array)
})
