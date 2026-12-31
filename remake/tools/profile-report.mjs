import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {gunzipSync} from 'node:zlib'

const mib=n=>+(n/1048576).toFixed(2)
const round=n=>+n.toFixed(2)
export function distribution(values){
  const a=values.filter(Number.isFinite).sort((a,b)=>a-b)
  if(!a.length) return null
  const p=q=>round(a[Math.ceil(q*a.length)-1])
  return {samples:a.length,p50:p(.5),p95:p(.95),p99:p(.99),max:p(1)}
}

function timing(frames){
  if(!frames.length||frames.some(f=>!(f.dt>0))) throw Error('Missing frame intervals')
  const metric=name=>distribution(frames.map(f=>f[name]))
  const fps=1000*frames.length/frames.reduce((sum,f)=>sum+f.dt,0)
  return {fps:round(fps),ms:metric('dt'),cpu:metric('cpu'),render:metric('render'),gpu:metric('gpu'),
    scale:metric('scale'),calls:metric('calls'),triangles:metric('triangles'),people:metric('people'),cars:metric('cars'),
    dispose:metric('dispose'),buffers:metric('buffers'),bytes:metric('bytes'),
    over33:frames.filter(f=>f.dt>33).length,
    over100:frames.filter(f=>f.dt>100).length,
    worst:frames.reduce((a,b)=>a.dt>b.dt?a:b)}
}

export function summarize(lap,base){
  const {frames,legs,jumps,resources:r,retained,heap,jobs,commits}=lap
  const phases=Object.groupBy(frames,f=>f.phase)
  const movement=timing(frames)
  const problems=[]
  for(const leg of legs){
    if(!leg.reached||!phases[leg.name]?.length) problems.push('Incomplete '+leg.name)
    if(leg.skips) problems.push('No draw during '+leg.name)
  }
  if(frames.some(f=>!f.calls||!f.triangles||f.cells!==9||!f.clear))
    problems.push('Empty render, lost coverage or obstructed player')
  if(r.outstanding||r.cells!==9||r.x!==base.resources.x||r.z!==base.resources.z)
    problems.push('Did not settle at spawn')
  const held=retained.usedSize+retained.backingStorageSize
  const baseline=base.retained.usedSize+base.retained.backingStorageSize
  const residency={...r,sceneMiB:mib(r.sceneBytes),heapMiB:mib(heap.usedSize),retainedMiB:mib(retained.usedSize),
    backingMiB:mib(retained.backingStorageSize),heldChangePct:round((held/baseline-1)*100),
    sceneChangePct:round((r.sceneBytes/base.resources.sceneBytes-1)*100)}
  const travel=commits.filter(c=>c.phase)
  const driving=frames.filter(f=>f.phase==='drive'&&!f.ready)
  const progress=driving.length?Math.hypot(driving.at(-1).x-driving[0].x,driving.at(-1).z-driving[0].z):0
  if(driving.length>5&&progress<.01) problems.push('Car frozen during cell handover')
  const transitions=travel.map(c=>{
    const f=frames.find(f=>f.phase===c.phase&&f.t>=c.t)
    return {...c,draw:f?.render,dispose:f?.dispose,buffers:f?.buffers,bytes:f?.bytes,frame:f?.dt}
  })
  const stream={transitions,staging:distribution((lap.stages??[]).map(s=>s.ms)),prepare:distribution(travel.map(c=>c.prepare)),commit:distribution(travel.map(c=>c.commit)),
    peakPosted:lap.peak,peakWaiting:distribution(frames.map(f=>f.queue)).max,
    drivingPendingFrames:driving.length,drivingPendingMetres:round(progress),
    cells:jobs.length,parse:distribution(jobs.map(j=>j.parse)),bake:distribution(jobs.map(j=>j.bake)),
    roundTrip:distribution(jobs.map(j=>j.total)),publish:distribution(travel.map(c=>c.ms)),
    jumps,teleportPublish:distribution(commits.filter(c=>!c.phase).map(c=>c.ms))}
  return {movement,byLeg:Object.fromEntries(Object.entries(phases).map(([k,v])=>[k,timing(v)])),
    legs,stream,residency,problems}
}

export function firstMovement(lap){
  const sprint=lap.byLeg.sprint
  return !!sprint&&!sprint.over100&&lap.legs.some(leg=>leg.name==='sprint'&&leg.reached&&!leg.skips)
}

export async function report(folder){
  const meta=JSON.parse(await readFile(resolve(folder,'meta.json')))
  const load=async i=>JSON.parse(gunzipSync(await readFile(resolve(folder,'lap-'+i+'.json.gz'))))
  const base=await load(0),laps=[]
  for(let i=1;i<=meta.runs;i++) laps.push(summarize(await load(i),base))
  const warmup=summarize(base,base)
  const sprint=warmup.byLeg.sprint
  const [width,height]=meta.device.size
  const checks={
    firstMovement:firstMovement(warmup),
    startup:meta.starts.length===3&&meta.starts.every(b=>b.ms<=5000),
    launchGoal:meta.starts.every(b=>b.ms<=3000),
    hitches:laps.every(l=>l.movement.ms.max<=33),
    pacing:laps.every(({movement:m})=>m.fps>=60&&m.ms.p95<=20&&m.ms.p99<=33),
    traversal:laps.every(l=>!l.movement.over100),
    residency:laps.every(({residency:r})=>Math.max(Math.abs(r.heldChangePct),Math.abs(r.sceneChangePct))<=10),
    coverage:!meta.errors.length&&!warmup.problems.length&&laps.every(l=>!l.problems.length)
  }
  const lines=[
    '# Offline '+(meta.mall??'district')+' at '+width+' × '+height,'',
    meta.cpu.trim()+' · '+(meta.device.backend?meta.device.backend+' · ':'')+meta.device.gpu+' · Chromium '+meta.browser,
    '',meta.activity+' activity · '+(meta.sunset?'sunset':'daylight')+' · '+mib(meta.htmlBytes)+' MiB HTML',
    '', 'Fresh browser launches in ms — '+meta.starts.map(b=>round(b.ms)).join(', '),'',
    'Page load to first movement in ms — '+round(base.legs.find(leg=>leg.name==='sprint')?.firstMove??NaN),'',
    'First sprint worst frame in ms — '+(sprint?.ms.max??'missing'),'',
    'Measured render scale p50 — '+laps.map(l=>l.movement.scale?.p50??'unknown').join(', '),'',
    '| Lap | FPS | p95 ms | p99 ms | Worst ms | CPU p95 | GPU p95 | Cell publish p95 | Burst ms | Held heap MiB | Backing MiB | Scene MiB |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|'
  ]
  for(const [i,{movement:m,stream:s,residency:r}] of laps.entries()){
    lines.push('| '+[i+1,m.fps,m.ms.p95,m.ms.p99,m.ms.max,m.cpu.p95,m.gpu?.p95??'n/a',s.publish?.p95??'n/a',
      round(s.jumps[1].ms),r.retainedMiB,r.backingMiB,r.sceneMiB].join(' | ')+' |')
  }
  lines.push('','Speculative world preparation p95 in ms — '+laps.map(l=>l.stream.staging?.p95??'n/a').join(', '),'',
    'First frame after each streamed transition. CPU milliseconds, allocation calls and requested buffer capacity.','',
    '| Lap | Leg | Cell | Prepare | Commit | Draw | Dispose | Buffers | MiB | Frame |',
    '|---|---|---|---:|---:|---:|---:|---:|---:|---:|')
  for(const [i,l] of laps.entries()) for(const c of l.stream.transitions){
    lines.push('| '+[i+1,c.phase,c.key,...[c.prepare,c.commit,c.draw,c.dispose,c.buffers,c.bytes/1048576,c.frame]
      .map(x=>Number.isFinite(x)?round(x):'—')].join(' | ')+' |')
  }
  lines.push('','Short-run checks against desktop thresholds. Teleports are timed separately.',
    ...Object.entries(checks).map(([name,ok])=>'- '+name+' — '+(ok?'pass':'investigate')),
    ...meta.errors,...warmup.problems.map(p=>'Warm-up — '+p),...laps.flatMap(l=>l.problems),'')
  await writeFile(resolve(folder,'summary.json'),JSON.stringify({meta,checks,warmup,laps},null,2))
  await writeFile(resolve(folder,'report.md'),lines.join('\n'))
  console.log(lines.join('\n'))
  return checks
}
