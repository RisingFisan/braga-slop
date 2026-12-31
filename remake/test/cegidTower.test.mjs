import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {commercial} from '../sites/commercial.mjs'
import {Finish} from '../sites/finishes.mjs'
import {districtSamples,filteredSurvey,readSurvey} from '../compiler/terrainSurvey.mjs'
import {grade} from '../dist/terrain.js'
import {world} from '../dist/world.js'
import {landmarkRay} from './landmark-ray.mjs'

// Regression anchors for the Cegid/Primavera tower beside Minho Center.
// The original record (src/landmarks/enterprise.js primavera) places 76
// tangent joints on a 12.489 x 17.503 m ellipse with record height 35.402
// and 21 + 2 pane rows on its mounting UVs; the March 2024 owner views in
// .cache/refs/minho-owner-2024-03 show that fine grid above the eyebrow.
const ledge=10.55,top=35.4,shoulder=top-1.932,columns=76,rows=23
const bounds=[]
for(let k=0;k<=21;k++) bounds.push(ledge+(shoulder-ledge)*k/21)
for(let k=1;k<=2;k++) bounds.push(shoulder+(top-shoulder)*k/2)

const snapshot=loadWorld(),sheet=filteredSurvey(readSurvey(undefined,snapshot)),grid=districtSamples(sheet)
const floorAt=(x,z)=>grade(grid,x,z)
const site=world.commercial.find(s=>s.id==='cegid')
const host=snapshot.byId.get(site.building)
const base=floorAt(site.x,site.z)
const mesh=commercial(site,host,floorAt)
const ray=landmarkRay(mesh,site,base)
const c=Math.cos(site.angle),s=Math.sin(site.angle)
const local=(x,z)=>{const dx=x-site.x,dz=z-site.z;return [dx*c+dz*s,dz*c-dx*s]}

// Tower skin panes: glass triangles above the eyebrow on the ellipse.
// The podium roof skylights also use glass but sit far outside the ellipse.
const panes=[]
for(let i=0;i<mesh.indices.length;i+=3){
  const ids=[mesh.indices[i],mesh.indices[i+1],mesh.indices[i+2]]
  if(mesh.masonry[ids[0]]!==Finish.glass) continue
  const pts=ids.map(id=>{
    const [u,v]=local(mesh.positions[3*id],mesh.positions[3*id+2])
    return {u,v,y:mesh.positions[3*id+1]-base,id}
  })
  const y=(pts[0].y+pts[1].y+pts[2].y)/3
  const u=(pts[0].u+pts[1].u+pts[2].u)/3,v=(pts[0].v+pts[1].v+pts[2].v)/3
  const q=(u/12.489)**2+(v/17.503)**2
  if(y>ledge+.01&&q>.95&&q<1.05) panes.push({pts,y,u,v})
}

test('cegid tower glass forms the 76-column, 23-row curtain grid from the eyebrow to the roof',()=>{
  assert.equal(panes.length,columns*rows*2)
  const cols=new Set(), rws=new Set()
  let low=Infinity,high=-Infinity,maxU=0,maxV=0
  for(const pane of panes){
    const theta=Math.atan2(pane.u/12.489,pane.v/17.503)
    cols.add(Math.round(((theta+Math.PI*2)%(Math.PI*2))/(Math.PI*2/columns))%columns)
    let k=0
    while(k<rows-1&&pane.y>bounds[k+1]) k++
    rws.add(k)
    for(const p of pane.pts){
      low=Math.min(low,p.y); high=Math.max(high,p.y)
      maxU=Math.max(maxU,Math.abs(p.u)); maxV=Math.max(maxV,Math.abs(p.v))
    }
  }
  // Count and direction: every column around the full ellipse and every
  // row between the two endpoints is present exactly once per segment.
  assert.equal(cols.size,columns)
  assert.equal(rws.size,rows)
  // Endpoints: the skin starts at the eyebrow ledge and ends at the roof.
  assert.ok(Math.abs(low-ledge)<.005&&Math.abs(high-top)<.005,`${low}..${high}`)
  // The flare peaks at the shoulder: semi-axes 12.489 and 17.503 at 1.005.
  assert.ok(Math.abs(maxU-12.489*1.005)<.02&&Math.abs(maxV-17.503*1.005)<.02,`${maxU} ${maxV}`)
})

test('cegid tower mullions and transoms read as metal joints around glass panes',()=>{
  const mid=k=>(bounds[k]+bounds[k+1])/2
  // Row centres see glass; row boundaries see the proud transom strips.
  for(const k of [0,5,12,20,21,22]) assert.equal(ray(1.11,mid(k),30),Finish.glass,'row '+k)
  for(const k of [1,3,12,22]) assert.equal(ray(1.11,bounds[k],30),Finish.metal,'transom '+k)
  // Joint 19 sits at the +X extreme of the ellipse; the middle of the
  // segment beside it does not, so the same ray sees glass there.
  const h=mid(5),scale=.989+.016*(h-ledge)/(shoulder-ledge)
  assert.equal(ray(30,h,0,-1,0,0),Finish.metal)
  const th=Math.PI*2*19.5/columns
  assert.equal(ray(30,h,17.503*scale*Math.cos(th),-1,0,0),Finish.glass)
})

test('cegid tower panes carry individual reflection tints and rebuild identically',()=>{
  // tint() quantises to 8-bit channels, so count variation per row and
  // per column instead of expecting one colour per pane.
  const color=p=>{
    const i=3*p.id
    return [mesh.colors[i],mesh.colors[i+1],mesh.colors[i+2]].join(',')
  }
  const rowColors=new Map(),colColors=new Map()
  for(const pane of panes){
    const theta=Math.atan2(pane.u/12.489,pane.v/17.503)
    const col=Math.round(((theta+Math.PI*2)%(Math.PI*2))/(Math.PI*2/columns))%columns
    let k=0
    while(k<rows-1&&pane.y>bounds[k+1]) k++
    for(const p of pane.pts){
      if(!rowColors.has(k)) rowColors.set(k,new Set())
      rowColors.get(k).add(color(p))
      if(!colColors.has(col)) colColors.set(col,new Set())
      colColors.get(col).add(color(p))
    }
  }
  // Every row varies across its columns and every column across its rows.
  for(const [k,colors] of rowColors) assert.ok(colors.size>20,'row '+k+' tints '+colors.size)
  for(const [col,colors] of colColors) assert.ok(colors.size>5,'column '+col+' tints '+colors.size)
  assert.deepEqual(commercial(site,host,floorAt),mesh)
})
