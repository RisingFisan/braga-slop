import {mkdirSync,writeFileSync,openSync,closeSync,writeSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {grade,columns,rows,west,north,step} from '../dist/terrain.js'
import {districtSamples,readSurvey,datum} from '../compiler/terrainSurvey.mjs'
import {importCity} from '../compiler/import-city.mjs'
import {profileHeight} from '../compiler/streetGrade.mjs'

// Each lane is piecewise linear between intersections with the actual
// triangle edges. Include the union for all three lines, since the width
// difference can reach its maximum where *either* edge changes gradient.
export function roadProfile({x,z,u,v,width,deck},grid,reference){
  const dx=u-x,dz=v-z,length=Math.hypot(dx,dz)
  if(!(length>0&&width>0)) return
  const nx=-dz*width/(2*length),nz=dx*width/(2*length)
  // Segments whose end caps reach the outer ring can have source nodes
  // outside the sampled sheet. A clamped coordinate is not an observation.
  let from=0,to=1
  for(const [a,d,lo,hi] of [[x,dx,west,west+(columns-1)*step],[z,dz,north,north+(rows-1)*step]]){
    if(!d){if(a<lo||a>hi) return;continue}
    const t=(lo-a)/d,s=(hi-a)/d
    from=Math.max(from,Math.min(t,s))
    to=Math.min(to,Math.max(t,s))
  }
  if(from>=to) return
  const cuts=[from,to]
  if(deck) for(const [s] of deck.profile) cuts.push(s/length)
  function crossings(a,d){
    for(let i=Math.floor(Math.min(a,a+d)/step)+1;i*step<Math.max(a,a+d);i++)
      cuts.push((i*step-a)/d)
  }
  for(const s of [-1,0,1]){
    const a=x+s*nx,b=z+s*nz
    crossings(a,dx)
    crossings(b,dz)
    crossings(a-b,dx-dz)
  }
  cuts.sort((a,b)=>a-b)
  let t0=from,centre=0,edge=0,cross=0,run=0,join=0
  let px=x,pz=z,measured=0,peak=0
  for(const t of cuts){
    if(t<from||t>to) continue
    const a=x+t*dx,b=z+t*dz,ds=(t-t0)*length
    if(ds<1e-7) continue
    const m=(t+t0)*length/2,A=x+dx*t0,B=z+dz*t0
    const upper=deck&&m>deck.profile[0][0]&&m<deck.profile.at(-1)[0]
    let slope,side
    if(upper){
      slope=Math.abs(profileHeight(deck.profile,t*length)-profileHeight(deck.profile,t0*length))/ds
      side=slope
    }else{
      const l=grade(grid,a-nx,b-nz),r=grade(grid,a+nx,b+nz)
      const left=grade(grid,A-nx,B-nz),right=grade(grid,A+nx,B+nz)
      cross=Math.max(cross,Math.abs(r-l)/width,Math.abs(right-left)/width)
      slope=Math.abs(grade(grid,a,b)-grade(grid,A,B))/ds
      side=Math.max(Math.abs(l-left),Math.abs(r-right))/ds
    }
    centre=Math.max(centre,slope)
    edge=Math.max(edge,side)
    run+=ds
    if(slope>peak){
      peak=slope
      px=(a+A)/2
      pz=(b+B)/2
      // Always record the underlying bare earth independently of the deck.
      measured=Math.abs(grade(reference,a,b)-grade(reference,A,B))/ds
    }
    t0=t
  }
  if(deck) for(const [point,k] of [[deck.profile[0],deck.start],[deck.profile.at(-1),deck.end]]){
    const [s,y]=point
    if(k===undefined&&s>=from*length&&s<=to*length)
      join=Math.max(join,Math.abs(grade(grid,x+dx*s/length,z+dz*s/length)-y))
  }
  return {centre,edge,cross,px,pz,measured,run,join}
}

// Scan each ground edge once. Measure changes of grade across all pairs
// of collinear neighbours, including the NW–SE diagonal. Also visit both
// triangles to catch steepest descents that obliquely cross those edges.
export function inspectTerrain(grid,reference,record=()=>{}){
  if(grid.length!==columns*rows||reference.length!==grid.length) throw Error('Terrain size mismatch')
  const report={vertices:grid.length,edges:0,bends:0,triangles:0,abrupt:0,steep:0,largestStep:0}
  const errors=new Float32Array(grid.length)
  let total=0,squares=0
  const diag=step*Math.SQRT2
  function check(k,offset,distance,previous,axis){
    const dh=grid[k+offset]-grid[k],real=reference[k+offset]-reference[k]
    const bend=previous?(grid[k-offset]-grid[k]+dh)/distance:0
    const realBend=previous?(reference[k-offset]-reference[k]+real)/distance:0
    report.edges++
    if(previous) report.bends++
    report.largestStep=Math.max(report.largestStep,Math.abs(dh))
    if(Math.abs(dh)>.45*distance||Math.abs(bend)>.2||Math.abs(real)>.45*distance||Math.abs(realBend)>.2){
      report.abrupt++
      record(k,axis,dh,real,bend,realBend)
    }
  }
  for(let j=0,k=0;j<rows;j++) for(let i=0;i<columns;i++,k++){
    const e=grid[k]-reference[k]
    if(!Number.isFinite(e)) throw Error('Non-finite terrain at '+k)
    total+=errors[k]=Math.abs(e)
    squares+=e*e
    if(i+1<columns) check(k,1,step,i>0,'E')
    if(j+1<rows) check(k,columns,step,j>0,'S')
    if(i+1<columns&&j+1<rows){
      check(k,columns+1,diag,i>0&&j>0,'SE')
      const a=grid[k],b=grid[k+1],c=grid[k+columns],d=grid[k+columns+1]
      const g1=Math.hypot(b-a,d-b)/step,g2=Math.hypot(c-a,d-c)/step
      report.triangles+=2
      report.steep+=(g1>.45?1:0)+(g2>.45?1:0)
    }
  }
  errors.sort()
  return {...report,mean:total/grid.length,rms:Math.sqrt(squares/grid.length),
    median:errors[errors.length>>1],p95:errors[Math.floor(errors.length*.95)],max:errors.at(-1)}
}

const round=x=>Math.round(x*1000)/1000
function csv(file,header,generate){
  const fd=openSync(file,'w')
  let data=header+'\n'
  try{
    generate(line=>{
      data+=line+'\n'
      if(data.length>65536){writeSync(fd,data);data=''}
    })
    writeSync(fd,data)
  }finally{closeSync(fd)}
}

export function audit({metadata:{grid},chunks},out){
  mkdirSync(out,{recursive:true})
  const reference=districtSamples(readSurvey()),seen=new Set()
  let result
  csv(new URL('edges.csv',out),'x,z,axis,game_m,dgt_m,rise_m,dgt_rise_m,bend,dgt_bend',emit=>{
    result=inspectTerrain(grid,reference,(k,axis,dh,real,bend,realBend)=>{
      emit([west+k%columns*step,north+Math.floor(k/columns)*step,axis,
        ...[grid[k]+datum,reference[k]+datum,dh,real,bend,realBend].map(round)].join(','))
    })
  })
  const tally={roads:0,paths:0,length:0,deckSegments:0,modelledSeparately:0,degenerate:0,outside:0}
  csv(new URL('roads.csv',out),'way,row,name,kind,x,z,u,v,centre,edge,cross,peak_x,peak_z,mdt_at_peak,deck,open_end_ground_delta_m',emit=>{
    for(const chunk of chunks.values()) for(const road of chunk.roads){
      if(seen.has(road)) continue
      seen.add(road)
      if(road.replaced){tally.modelledSeparately++;continue}
      const p=roadProfile(road,grid,reference)
      if(!p){
        tally[road.x===road.u&&road.z===road.v?'degenerate':'outside']++
        continue
      }
      if(road.deck) tally.deckSegments++
      const {way,id,name,kind,x,z,u,v}=road
      tally[kind<6?'roads':'paths']++
      tally.length+=p.run
      emit([way,id,'"'+(name||'').replaceAll('"','""')+'"',kind,x,z,u,v,
        ...[p.centre,p.edge,p.cross,p.px,p.pz,p.measured,Number(!!road.deck),p.join].map(round)].join(','))
    }
  })
  const report={...result,...tally,sourceSegments:seen.size}
  writeFileSync(new URL('summary.json',out),JSON.stringify(report,null,2)+'\n')
  return report
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  console.log(audit(importCity(),new URL('../../.cache/remake/terrain/audit',import.meta.url)))
