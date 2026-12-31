import test from 'node:test'
import assert from 'node:assert/strict'
import {Batch} from '../shared/render/geometry.js'
import {loadWorld} from '../../tools/snapshot.mjs'
import {Finish} from '../sites/finishes.mjs'
import {landmarkMesh} from '../sites/masonry.mjs'
import {statue} from '../sites/sculpture.mjs'
import {municipalFountain} from '../sites/municipal.mjs'
import {stairGrade} from '../sites/escadaria.mjs'
import {landmarkRay,landmarkUVScale} from './landmark-ray.mjs'
import {world} from '../dist/world.js'
import {bake} from '../dist/buildings.js'
import {cell} from '../dist/cells.js'
import {furniture} from '../dist/scenery.js'
import {computeNormals,grade,sampleGrid} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'

test('all relief and statue poses keep their winding, stone grain and geometry budgets after packing',()=>{
  const poses=['gathered','prayer','teaching','open','reading','staff']
  for(const [detail,vertices,triangles] of [['relief',160,248],['parapet',200,320],['full',560,940]]){
    for(const pose of poses) for(const mirror of [true,false]){
      // Smallest chapel figure at the furthest sanctuary, stressing precision.
      const b=new Batch()
      b.in(4601,377,905,1.744,()=>statue(b,0,0,0,.575,0xe0cdb0,
        {pose,detail,mirror,turn:.35,hair:mirror?'veil':'beard'}))
      const mesh=landmarkMesh(b,[])
      const positions=Float32Array.from(mesh.positions),indices=Uint32Array.from(mesh.indices)
      const normals=computeNormals(positions,indices)
      assert.ok(positions.length<=vertices*3&&indices.length<=triangles*3)
      assert.ok(positions.every(Number.isFinite)&&b.n.every(Number.isFinite))
      assert.ok(mesh.masonry.every(id=>id===Finish.carved))
      assert.ok(new Set(mesh.colors).size>30)
      for(let i=0;i<indices.length;i+=3){
        const a=indices[i]*3,d=indices[i+1]*3,e=indices[i+2]*3,p=positions
        const u=p[d]-p[a],v=p[d+1]-p[a+1],w=p[d+2]-p[a+2]
        const r=p[e]-p[a],t=p[e+1]-p[a+1],q=p[e+2]-p[a+2]
        const facing=j=>normals[j]*(v*q-w*t)+normals[j+1]*(w*r-u*q)+normals[j+2]*(u*t-v*r)
        assert.ok(facing(a)+facing(d)+facing(e)>0,detail+' '+pose+' face '+i/3)
      }
      const uv=landmarkUVScale({...mesh,positions,indices,normals},()=>true)
      assert.ok(uv.edges>0&&uv.maxRepeatsPerMetre>.22&&uv.maxRepeatsPerMetre<.35)
    }
  }
})

test('the first visible carved faces sit on their shelves in the packed city and garden batches',()=>{
  const city=loadWorld(),grid=sampleGrid((x,z)=>stairGrade(world.escadaria,x,z,city.height(x,z)))
  const floor=(x,z)=>grade(grid,x,z)
  const props=new Set(['paco','portaNova','santaBarbara','escadaria'])
  // The Ponte portal follows the actual front edge, slightly skewed
  // relative to the nominal site bearing.
  const [ax,az,bx,bz]=city.byId.get(world.ponte.building).rings[0].slice(-4)
  const chapel={x:(ax+bx)/2,z:(az+bz)/2,angle:Math.atan2(az-bz,ax-bx)}
  const sites=[
    // Landmark, local centre at feet, scale and turn of the head.
    ['saoMarcos',0,10.878,.553,1.236,.24],['congregados',3.997,9.894,.709,1.944,.24],
    ['terceiros',0,15.45,.54,1.643,.24],['santiago',9.14,6.407,-7.594,.93,.24],
    ['vicente',0,12.793,.65,1.269,.24],['coimbras',2.742,6.972,3.506,.88,.28],
    ['cathedral',0,10.52,.394,1.963,.151],['raio',1.482,5.197,.701,.825,.28],
    ['municipal',0,6.461,.56,1.036,-.17],['ponte',0,3.244,.71,.575,.167,chapel],
    ['paco',0,5.51,0,.834,-.197],['santaBarbara',0,3.906,0,.958,-.17],
    ['portaNova',0,10.974,0,.914,.159],['sameiro',6.513,1.764,18.2,2.207,.176],
    ['bom',4.02,7.353,.832,1.728,.24],['escadaria',7.93,4.265,-3.75,1.117,.33],
    ['nogueira',0,1.278,1.274,1.507,.37,{x:261.78,z:-304,angle:-.034}],
    ['nogueira',0,3.575,0,.958,-.17,{x:263.39,z:-269,angle:-.035}]
  ]
  for(const [name,x,h,z,scale,turn,anchor] of sites){
    const site=anchor??world[name],source=city.byId.get(world[name].building)
    const mesh=props.has(name)?furniture(grid,[],cell(site.x,site.z).join(',')):bake({...source,base:0},grid)
    const c=Math.cos(site.angle),s=Math.sin(site.angle)
    const at=(u,v)=>[site.x+c*u-s*v,site.z+s*u+c*v]
    // The gate and the Terceiros front are aligned to their thresholds.
    const base=name==='escadaria'?179.12:name==='sameiro'?floor(...at(x,z)):
      name==='santiago'?floor(...at(0,-14)):name==='terceiros'?floor(...at(0,1)):
      name==='ponte'?floor(world.ponte.x,world.ponte.z):floor(site.x,site.z)
    const ray=landmarkRay(mesh,site,base)
    const nose=ray.hit(x-scale*(.014+.147*Math.sin(turn)),h+1.465*scale,z+.77*scale)
    assert.equal(nose?.finish,Finish.carved,name)
    assert.ok(nose.z-z>.128*scale&&nose.z-z<.152*scale,name+' sculpted profile')
    const support=ray.hit(x,h+.053,z,0,-1,0)
    assert.equal(support?.finish,Finish.carved,name)
    assert.ok(support.y>=h-.001&&support.y<=h+.026,name+' plinth')
    if(name==='nogueira'&&z>0){
      const walls=new Walls(mesh.walk),[px,pz]=at(x,z)
      assert.ok(!walls.clear({x:px,z:pz})&&walls.clear({x:px,z:pz+1.5}))
    }
    // At the original 5 mm gap a low horizontal ray passed straight
    // through the pedestal and showed a sliver of sky above the shaft.
    const joint=(u,capY,v,depth,view=ray)=>{
      for(const row of [.0825,.211]){
        const hit=view.hit(u,capY+row,v+depth+.21)
        assert.ok(hit&&hit.distance<.22&&hit.finish===Finish.carved,name+' cap at '+[u,capY,v])
      }
    }
    if(name==='bom'){
      for(const side of [-1,1]) for(const degrees of [0,19,38,57]){
        const a=degrees*Math.PI/180
        const [px,pz]=at(side*13.2*Math.cos(a),6.95+13.2*Math.sin(a))
        const view=landmarkRay(mesh,{x:px,z:pz,angle:site.angle+side*(Math.PI/2+a)},floor(px,pz))
        joint(0,1.617,0,1.517/2,view)
        // The neck overlaps the cap below and its top supports both
        // sides of the robe with no daylight underneath the hem.
        for(const offset of [-.26,.26]){
          const top=view.hit(offset,2.597,0,0,-1,0)
          assert.ok(top?.finish===Finish.carved&&Math.abs(top.y-2.548)<.001)
        }
        const face=view.hit(0,2.54+1.43*1.465,.95)
        assert.ok(face?.finish===Finish.carved&&face.z>.125)
      }
    }
    if(name==='escadaria') joint(x,2.1+1.892,z,.676/2)
    if(name==='portaNova') joint(0,9.84,0,1.265/2)
    if(name==='paco'){
      // Eight outward-facing putti support the bowl below the six spouts.
      for(let i=0;i<8;i++){
        const view=landmarkRay(mesh,{...site,angle:site.angle+i*Math.PI/4},base)
        const nose=view.hit((i%2?-1:1)*.048,2.905,1.15)
        assert.ok(nose?.finish===Finish.carved&&Math.abs(nose.z-.692)<.004)
      }
    }
  }
})

test('the seated Fonte do Pelicano faces share the carved relief and the inward spouts meet their mouths',()=>{
  const site=world.municipalFountain,mesh=municipalFountain(site,0)
  for(const sign of [-1,1]){
    const ray=landmarkRay(mesh,{...site,angle:site.angle-.189+sign*Math.PI/2},0)
    const profile=ray.hit(0,2.422,-4.121)
    assert.ok(profile?.finish===Finish.carved&&Math.abs(profile.z+4.166)<.004)
    const spout=ray.hit(0,2.385,-4.223,0,0,1)
    assert.ok(spout&&Math.abs(spout.z+4.202)<.003)
  }
})
