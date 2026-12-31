import {finishPlain,masonry} from './masonry.mjs'
// Mercado Cultural do Carandá, inferred exterior from src/landmarks/modern.js.
// The surviving line of columns stands apart from the enclosed hall.
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {both,chalk,slate} from '../src/scenery/architecture.js'
import {glass,concrete} from '../src/scenery/modernkit.js'

export function caranda(site,source,floor){
  const b=new Batch(),blocks=[{rings:source.rings}]
  function footprint(x,z,width,depth){
    const ring=[]
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const [px,,pz]=b.xyz(x+u*width/2,0,z+v*depth/2)
      ring.push(px,pz)
    }
    blocks.push({rings:[ring]})
  }
  function ground(u,v){
    const [x,y,z]=b.xyz(u,0,v)
    return floor(x,z)-y
  }
  b.in(site.x,floor(site.x,site.z),site.z,site.angle,()=>{
    b.box(0,1.63,-38.39,25.05,6.319,76.66,concrete)
    b.box(0,4.77,-38.335,25.43,.345,76.914,chalk)
    b.box(3.21,5.029,-44.668,11.66,4.966,51.356,0xcac0ad)
    // Step the inferred plinth by bay. Keep the two transoms and the head
    // level under the canopy, but fit the glazing and handles to each sill.
    const bay=23.708/17,metal=0x718082,head=3.986
    const bottoms=[]
    for(let i=-8;i<=8;i++){
      const u=i*bay,levels=[-.5,0,.5].map(k=>ground(u+k*bay,.255))
      const bottom=Math.min(...levels)-.12,sill=Math.max(...levels)+.18
      bottoms.push(bottom)
      const plinth=sill-.11
      b.box(u,(bottom+plinth)/2,.049,bay,plinth-bottom,.39,concrete,S.stone)
      b.box(u,(sill+head)/2,.042,bay,head-sill,.23,slate,S.rust)
      const shaded=(i+8)%7===1||(i+8)%8===2
      const shade=tint(glass,(shaded?.932:1.027)*.83)
      b.panel(u,(sill+head)/2,.173,bay-.056,head-sill,shade,S.glass)
      b.box(u,2.186,.193,bay,.048,.05,slate,S.rust)
      b.box(u,2.77,.208,bay,.075,.075,metal,S.rust)
      b.box(u,sill-.055,.06,bay,.11,.39,slate,S.rust)
      b.box(u,3.83,1.41,.056,.08,3.03,slate,S.rust)
      if(i%5===0){
        b.box(u,(2.77+sill)/2,.217,.063,2.77-sill,.078,metal,S.rust)
        for(const s of both) b.box(u+s*.13,sill+1.04,.221,.041,.65,.105,0xb8a67f,S.rust)
      }
    }
    for(let i=0;i<=17;i++){
      const bottom=Math.min(bottoms[Math.max(0,i-1)],bottoms[Math.min(16,i)])
      b.box((i-8.5)*bay,(bottom+head)/2,.21,i%4===0?.12:.057,head-bottom,.11,metal,S.rust)
    }
    b.box(0,3.97,3.01,25.64,.081,.083,slate)
    b.box(0,4.002,1.124,25.616,.272,3.795,concrete)
    footprint(0,0,23.708,.55)
    for(const s of both){
      b.in(s*12.566,0,-38.39,-s*Math.PI/2,()=>{
        b.panel(0,3.327,.028,74.77,1.41,glass)
        for(let i=0;i<=30;i++){
          const u=-37.45+i*2.5,bottom=Math.min(-.203,ground(u,.29)-.2)
          b.box(u,(4.571+bottom)/2,.079,.26,4.571-bottom,.42,concrete)
        }
        // The imported wall drifts slightly inwards along the run of fins.
        footprint(.05,-.36,75.26,1.298)
      })
    }
  })
  // The surviving lintels form separate runs. Use a single bearing level
  // per run, extending the downhill shafts and keeping the missing bays open.
  const pitch=Math.hypot(4.14,5.268),angle=Math.atan2(4.14,5.268)
  const columns=Array.from({length:12},(_,i)=>{
    const x=782+i*4.14,z=425-i*5.268
    return {x,z,y:floor(x,z)}
  })
  for(const [first,last] of [[0,0],[1,3],[4,6],[7,9],[10,11]]){
    const bearing=Math.max(...columns.slice(first,last+1).map(p=>p.y))+4.645
    for(let i=first;i<=last;i++){
      const {x,y,z}=columns[i],top=bearing-y
      b.in(x,y,z,angle,()=>{
        const shaft=top-.446,foot=-.314
        b.box(0,(shaft+foot)/2,0,.469,shaft-foot,.513,0xab9d88,S.stone)
        b.box(0,.15,0,.5,.36,.54,0x897f71,S.stone)
        b.box(0,top-.5,0,.54,.12,.58,0x938775,S.stone)
        for(const s of both) for(const h of [1.32,2.75,top-.765])
          b.panel(0,h,s*.258,.464,.018,0x887d70)
        footprint(0,0,.469,.513)
        const span=(last-first)*pitch
        finishPlain(b,S.stone,()=>{
          b.box(0,top-.223,0,.681,.446,1.23,0xa79d89,S.stone)
          if(i===first&&span) b.box(0,top+.21,-span/2,.41,.42,span+.41,concrete,S.stone)
        })
      })
    }
  }
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.68),indices:b.index,blocks}
}
