import test from 'node:test'
import assert from 'node:assert/strict'
import {world} from '../dist/world.js'
import {furniture} from '../dist/scenery.js'
import {sampleGrid} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {cell} from '../dist/cells.js'
import {importCity} from './compiled-city.mjs'

test('garden trees retain collision and have a compact crown above the sightline',()=>{
  const grid=sampleGrid(()=>0)
  const tree={x:-448,z:-4.3,kind:'tree',a:0,scale:1}
  const garden=furniture(grid,[tree])
  const normal=furniture(grid,[{...tree,x:0}])
  function spread(mesh,x){
    return Math.max(...mesh.positions.filter((v,i)=>i%3===0).map(v=>Math.abs(v-x)))
  }
  assert.ok(spread(garden,tree.x)<2.1&&spread(normal,0)>2.1)
  assert.equal(garden.blocks.length,1)
  const walls=new Walls(garden.blocks,0)
  assert.ok(!walls.clear(tree)&&walls.clear({...tree,x:tree.x+.23}))
})

test('Campo das Hortas keeps mapped grass over paving and a clear station walk past the posts',()=>{
  const {chunks,metadata}=importCity()
  const props=[...chunks.values()].flatMap(t=>t.props)
  const has=(kind,x,z)=>props.some(p=>p.kind===kind&&Math.hypot(p.x-x,p.z-z)<.1)
  assert.ok(has('tree',-478.1,-.3)&&has('tree',-670.3,1.5))
  assert.ok(has('tree',-601.1,1.57)&&!has('tree',-666.1,18.2))
  for(const key of ['-5,0','-5,-1','-6,-1']){
    const tile=chunks.get(key)
    assert.equal(tile.ground.at(-1)[0],3)
  }
  const posts=[]
  for(const [key,tile] of chunks) for(const p of tile.props){
    if(p.kind!=='bollard'||p.x< -670||p.x> -420||p.z< -15||p.z>19) continue
    assert.equal(cell(p.x,p.z).join(','),key)
    posts.push(p)
  }
  assert.ok(posts.length>=48)
  assert.equal(new Set(posts.map(p=>[p.x,p.z].join())).size,posts.length)
  const walls=new Walls(furniture(metadata.grid,posts).blocks)
  for(const leg of [world.station.walk,[...world.station.walk].reverse()]){
    for(let i=1;i<leg.length;i++){
      const [x,z]=leg[i-1],[u,v]=leg[i]
      const end=walls.move({x,z},u-x,v-z,false)
      assert.ok(Math.hypot(end.x-u,end.z-v)<.001)
    }
  }
})
