import {readFile} from 'node:fs/promises'
import {inside} from '../dist/district.js'
import {walk} from '../dist/world/itineraries.js'
import {cityRoutes} from '../dist/world/routes.js'

// Equal weight per named segment. These probes test graph connectivity only.
// The browser scenarios separately check resident walls and blocked doors.
const raw=await readFile(new URL('../dist/world/manifest.js',import.meta.url),'utf8')
const manifest=JSON.parse(raw.slice('window.fixture='.length))
const {overview,routing}=manifest.packages
  ?JSON.parse((await readFile(new URL('../dist/world/'+manifest.packages.map,import.meta.url),'utf8'))
    .slice('document.currentScript.receive('.length,-1))
  :manifest
const route=cityRoutes(overview,routing),arch=walk[0]
const counts={all:{turns:0,bearings:0},within500m:{turns:0,bearings:0}}
for(const [x,z,u,v,,name] of overview){
  const p={x:(x+u)/2,z:(z+v)/2}
  if(name==null||!inside(p.x,p.z)) continue
  const result=route(p,arch)?'turns':'bearings'
  counts.all[result]++
  if(Math.hypot(p.x-arch.x,p.z-arch.z)<=500) counts.within500m[result]++
}
console.log('Named segment midpoints to Arco da Porta Nova, before collision checks',counts)
