import {railRoof} from '../src/world/sites/rail.js'
import {dSegment2} from '../src/core/math.js'
import {Batch} from '../src/render/geometry.js'
import {cell} from './dist/cells.js'
import {step,columns,rows,west,north,grade} from './dist/terrain.js'
import {world as city} from './dist/world.js'
import {Finish} from './finishes.mjs'

// Resolve by both ends of each track. Snapshot row order and digitisation
// direction can change between imports. Never guess at a branch or switch.
function track(roads,[x,z],[u,v]){
  const joins=(p,x,z,u,v)=>p[0]===x&&p[1]===z&&p.at(-2)===u&&p.at(-1)===v
  const matches=roads.filter(({p})=>joins(p,x,z,u,v)||joins(p,u,v,x,z))
  if(matches.length!==1) throw Error('Check station track at '+[x,z])
  const p=matches[0].p
  if(joins(p,x,z,u,v)) return p
  const reversed=[]
  for(let i=p.length-2;i>=0;i-=2) reversed.push(p[i],p[i+1])
  return reversed
}

export function railShed(b){
  const z=(b.minZ+b.maxZ)/2
  return b.id===0&&z<city.station.railEnd&&railRoof((b.minX+b.maxX)/2,z)
}

export function compileRailway(world,chunks,grid){
  const end=city.station.railEnd
  if(!Number.isFinite(end)) throw Error('Missing station rail extent')
  const runs=[],roads=world.roads.filter(r=>r.kind===11&&!r.underground)
  const stop=north+(rows-1)*step
  for(const links of [...city.station.trackRuns,...city.station.crossovers]){
    let s=0,previous
    for(let i=1;i<links.length;i++){
      const p=track(roads,links[i-1],links[i])
      for(let j=2;j<p.length&&p[j-1]<stop;j+=2){
        let x=p[j-2],z=p[j-1]
        if(p[j+1]<=z) throw Error('Check direction of station track at '+[x,z])
        // Keep the platform limit and every change of gradient as an
        // exact cross-section. Sleeper spacing continues through the cut.
        const cuts=[end,...city.station.approachGrade.map(pt=>pt[0]),stop]
          .filter(v=>v>z&&v<p[j+1]&&v<stop)
        cuts.push(Math.min(p[j+1],stop))
        for(const v of cuts){
          const u=v===p[j+1]?p[j]:x+(p[j]-x)*(v-z)/(p[j+1]-z)
          const angle=Math.atan2(u-x,v-z),joint=previous?(previous[7]+angle)/2:angle
          if(previous) previous[7]=joint
          previous=[x,z,u,v,s,links.length===2,joint,angle]
          runs.push(previous)
          s+=Math.hypot(u-x,v-z)
          x=u;z=v
        }
      }
    }
  }

  // The elevation raster sinks beneath the shed. Extend the level concourse
  // datum through the yard, easing the shoulders back into the existing DEM.
  const level=grade(grid,runs[0][0],runs[0][1]),weights=new Map()
  for(const [x,z,u,v] of runs){
    if(z>=end) continue
    for(let i=Math.floor((u-west-14)/step);i<=(x-west+14)/step;i++)
      for(let j=Math.floor((z-north-14)/step);j<=(v-north+14)/step;j++){
        const a=west+i*step,b=north+j*step,index=j*columns+i
        const dist=Math.sqrt(dSegment2(a,b,x,z,u,v))
        if(dist>=14) continue
        const t=Math.min(1,(14-dist)/8)
        weights.set(index,Math.max(weights.get(index)??0,t*t*(3-2*t)))
      }
  }
  for(const [i,t] of weights){
    const x=west+i%columns*step,z=north+Math.floor(i/columns)*step
    // Spare every vertex that can contribute to a street or path triangle.
    if(world.segments.query(x,z,24).some(({ax,az,bx,bz,road})=>{
      const pad=road.width/2+step
      return road.kind<=9&&x>=Math.min(ax,bx)-pad&&x<=Math.max(ax,bx)+pad&&
        z>=Math.min(az,bz)-pad&&z<=Math.max(az,bz)+pad&&
        dSegment2(x,z,ax,az,bx,bz)<(road.width/2+step*Math.SQRT2)**2
    })) continue
    grid[i]=Math.round(1000*(grid[i]+(level-grid[i])*t))/1000
  }

  // Follow the surveyed ballast through Maximinos and Ferreiros. The two
  // spans above Rua Frei José Vilaça leave the street grade underneath.
  const profile=[[end,level],...city.station.approachGrade.map(([z,y],i)=>[z,i?y:level])]
  function height(z){
    if(z<=end) return level
    let i=1
    while(i<profile.length-1&&profile[i][0]<z) i++
    const [a,y]=profile[i-1],[b,h]=profile[i]
    return y+(h-y)*(z-a)/(b-a)
  }
  const bed=new Map()
  // Both Ferreiros platforms share the ballast gradient. Keep the taper
  // outside their back edges, including the full 3 m interpolation triangle.
  const reach=z=>Math.max(0,Math.min(1,(z-2010)/35))
  for(const [x,z,u,v] of runs){
    if(z<end) continue
    const shoulder=6.5+14*reach(v)
    for(let i=Math.ceil((Math.min(x,u)-shoulder-west)/step);i<=(Math.max(x,u)+shoulder-west)/step;i++)
      for(let j=Math.ceil((z-north-shoulder)/step);j<=Math.min(rows-1,(v-north+shoulder)/step);j++){
        const a=west+i*step,b=north+j*step,index=j*columns+i
        if(b<=end||city.station.railBridges.some(([lo,hi])=>b>lo-5&&b<hi+5)) continue
        const dist=Math.sqrt(dSegment2(a,b,x,z,u,v))
        if(dist>shoulder||dist>=(bed.get(index)??Infinity)) continue
        bed.set(index,dist)
      }
  }
  for(const [i,d] of bed){
    const z=north+Math.floor(i/columns)*step
    // Allow for skew grid triangles below the sleepers. Recess the bed
    // 25 mm under the ballast and taper into the retained side streets.
    const extension=reach(z),shoulder=6.5+14*extension
    const t=Math.max(0,Math.min(1,(shoulder-d)/(shoulder-4.4-8*extension)))
    const recess=.025*Math.min(1,Math.max(0,(z-end-step)/8))
    grid[i]=Math.round(1000*(grid[i]+(height(z)-recess-grid[i])*t*t*(3-2*t)))/1000
  }
  // Keep the worker input compact. Individual sleepers are baked per owner
  // cell, with their phase measured continuously from the same buffer.
  for(const [x,z,u,v,start,switchTrack,first,last] of runs){
    const length=Math.hypot(u-x,v-z),n=Math.ceil(length/12)
    const tangent=Math.atan2(u-x,v-z)
    const at=i=>[x+(u-x)*i/n,z+(v-z)*i/n]
    for(let i=0;i<n;i++){
      const tile=chunks.get(cell(...at(i+.5)).join(','))
      if(!tile) throw Error('Station track outside imported district')
      const parts=tile.railway??=[]
      const a=at(i),b=at(i+1)
      const segment=[...a,...b,height(a[1]),start+length*i/n,i?tangent:first,i===n-1?last:tangent]
      if(z>=end) segment.push(height(b[1]),Number(switchTrack))
      parts.push(segment)
    }
  }
}

// Dimensions follow the original Ferreiros/Braga track renderer. The bed
// stays flush enough for the walkable terrain and carries no barrier collider.
export function railway(segments,key){
  const b=new Batch(),tags=[]
  const tag=(first,kind)=>tags.push([first,b.p.length/3,kind])
  // Inferred bearing walls parallel to the two tracks. Keep them inside
  // the measured deck edges, with an unobstructed gap for both trains.
  for(const [x,z,u,v,top] of city.station.abutments){
    if(cell((x+u)/2,(z+v)/2).join(',')!==key) continue
    const first=b.p.length/3
    const wall=(low,high,width,color)=>b.beam([x,(low+high)/2,z],[u,(low+high)/2,v],high-low,width,color)
    wall(-27.6,top-.46,1.12,0xb0a99c)
    wall(top-.51,top,1.4,0xcac5bb)
    wall(-27.3,-26.29,1.34,0x948f88)
    tag(first,Finish.concrete)
  }
  for(const [x,z,u,v,h,start,first,last,finish=h,switchTrack] of segments){
    const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length
    const at=(d,w,y)=>{
      const a=first+(last-first)*d/length
      return [x+d*dx+w*Math.cos(a),h+(finish-h)*d/length+y,z+d*dz-w*Math.sin(a)]
    }
    function strip(a,ay,c,cy,color){
      b.face(at(0,a,ay),at(length,a,ay),at(length,c,cy),at(0,c,cy),color)
    }
    const gravel=b.p.length/3
    strip(-1.64,.045,1.64,.045,0x857c74)
    strip(-1.86,-.02,-1.64,.045,0x938a7f)
    strip(1.64,.045,1.86,-.02,0x938a7f)
    tag(gravel,Finish.gravel)
    strip(-1.86,-1.4,-1.86,-.02,0x71665e)
    strip(1.86,-.02,1.86,-1.4,0x71665e)
    if(city.station.railBridges.some(([lo,hi])=>z<hi+4&&v>lo-4)){
      strip(1.86,-1.4,-1.86,-1.4,0x655f57)
      for(const side of [-1,1]){
        b.beam(at(0,side*1.88,-.43),at(length,side*1.88,-.43),1.33,.34,0x98938b)
        b.beam(at(0,side*1.88,1.12),at(length,side*1.88,1.12),.065,.07,0x474948)
        const n=Math.ceil(length/1.85)
        for(let i=0;i<n;i++) b.beam(at(length*i/n,side*1.88,.18),at(length*i/n,side*1.88,1.12),.06,.06,0x474948)
      }
    }
    for(const side of [-.834,.834]){
      strip(side-.046,.08,side-.046,.227,0x795743)
      strip(side-.046,.227,side+.046,.227,0xd4d3cd)
      strip(side+.046,.227,side+.046,.08,0x795743)
    }
    for(let i=Math.ceil(start/.686);i*.686<start+length;i++){
      const d=i*.686-start
      b.beam(at(d,-1.305,.074),at(d,1.305,.074),.084,.228,switchTrack?0x918a7f:0xb0a599)
    }
  }
  const masonry=new Uint8Array(b.p.length/3)
  for(const [a,end,kind] of tags) masonry.fill(kind,a,end)
  return {positions:b.p,colors:b.c.map(v=>v*.64),indices:b.index,masonry,blocks:[]}
}
