import {inside} from '../dist/district.js'
import {drives} from '../dist/drive.js'
import {world} from '../dist/world.js'
import {parseArgs} from './capture-args.mjs'
import assert from 'node:assert/strict'

const route=drives[5]
const views={'santa-cruz':[220,16],'sao-marcos':[149,17],raio:[315,13],congregados:[173,18],
  populo:[253,20],vinha:[52,5],gnration:[96,16],market:[351,10],
  biscainhos:[244,12],santiago:[161,14],crivos:[59,18],coimbras:[72,14],idolo:[5,6],termas:[343,5],
  brasileira:[210,18],rolao:[169,14],carmo:[354,18],terceiros:[252,18],nogueira:[0,16],vicente:[41,19],caranda:[63,5],
  domus:[331,5],blcs:[333,13],diogo:[70,6],arvore:[321,15],pio:[39,16],traje:[50,14],
  convertidas:[10,17],guadalupe:[56,16],imaculada:[47,17],
  ponte:[51.1,7],coreto:[9.34,2],lago:[262,-4],ilha:[32,-2],picoto:[124,18],
  rodovia:[95,3],'rodovia-campos':[110,3],sete:[34,6],'sete-oeste':[277,8],'sete-nascente':[41,7],
  escadaria:[81.49,12],bom:[81.475,27.5],sameiro:[68.16,13.22]}
export const presets={
  ...Object.fromEntries(world.centre.sights.filter(s=>s.pitch!==undefined).map(s=>{
    const [x,z]=s.walk.at(-1),[u,v]=s.lookAt
    return [s.id,[x,z,Math.atan2(u-x,z-v)*180/Math.PI,s.pitch,{WALK:'1',FIRST:'1'}]]
  })),
  ...Object.fromEntries(world.station.stops.flatMap(({at,id},i)=>{
    const position=world.station.walk[at],heading=[262,238,100][i]
    return [[id,[...position,heading,-5,{WALK:'1',FIRST:'1'}]],
      [id+'-return',[...position,(heading+180)%360,-5,{WALK:'1',FIRST:'1'}]]]
  })),
  ...Object.fromEntries(world.centre.sights.filter(s=>Object.hasOwn(views,s.id)).map(s=>{
    const [heading,pitch]=views[s.id]
    return [s.id,[...s.walk.at(-1),heading,pitch,{WALK:'1',FIRST:'1'}]]
  })),
  'ponte-bridge':[355.1,1059.4,83,3,{WALK:'1',FIRST:'1'}],
  'picoto-walk':[909.7,1407.8,322,8,{WALK:'1',FIRST:'1'}],
  'picoto-cross':[903.2,1359,352,3,{WALK:'1',FIRST:'1'}],
  'rodovia-pavilion':[1848,-423,95,2,{WALK:'1',FIRST:'1'}],
  'sete-ramal':[1741.15,-2126.09,357,4,{WALK:'1',FIRST:'1'}],
  'sete-poente':[1707.59,-2180.907,31,2,{WALK:'1',FIRST:'1'}],
  'sete-mina':[1814.77,-2212.05,338,3,{WALK:'1',FIRST:'1'}],
  'sete-sul':[1750.18,-2084.86,241,-1,{WALK:'1',FIRST:'1'}],
  'bom-adro':[3959.076,-519.394,81.475,20.5,{WALK:'1',FIRST:'1'}],
  'bom-largo':[3933.116,-515.502,81.48,10,{WALK:'1',FIRST:'1'}],
  'bom-virtudes':[3845.14,-502.08,81.49,13,{WALK:'1',FIRST:'1'}],
  'bom-estrada':[3826.792,-480.116,35,2,{WALK:'1',FIRST:'1'}],
  'bom-estrada-norte':[3841.441,-524.777,190,5,{WALK:'1',FIRST:'1'}],
  'elevador':[3663.246,-518.139,84.22,8,{WALK:'1',FIRST:'1'}],
  'elevador-topo':[3933.973,-531.708,354.4,1,{WALK:'1',FIRST:'1'}],
  'elevador-ponte':[3848.673,-563.022,178,8,{WALK:'1',FIRST:'1'}],
  'sameiro-front':[4562,898.406,99.92,14.44,{WALK:'1',FIRST:'1'}],
  'santiago-north':[-127.62,200.04,157,12,{WALK:'1',FIRST:'1'}],
  'santiago-south':[-119.86,218.48,337,12,{WALK:'1',FIRST:'1'}],
  'guadalupe-side':[558.2,-382.12,97,10,{WALK:'1',FIRST:'1'}],
  salvador:[-191,-283,0,9,{WALK:'1',FIRST:'1'}],
  'vinha-east':[-90,-259,355,2,{WALK:'1',FIRST:'1'}],
  'vinha-west':[-183,-265,46,0,{WALK:'1',FIRST:'1'}],
  arco:[-377.7,-24.4,82,12,{WALK:'1',FIRST:'1'}],
  se:[...world.centre.walk[4],74,18,{WALK:'1',FIRST:'1'}],
  hortas:[...world.station.walk[2],147,5,{WALK:'1',FIRST:'1'}],
  republica:[...world.centre.walk[17],268,6,{WALK:'1',FIRST:'1'}],
  'republica-approach':[...world.centre.walk[14],24,3,{WALK:'1',FIRST:'1'}],
  'se-north':[...world.centre.walk[7],154,19,{WALK:'1',FIRST:'1'}],
  'se-south':[...world.centre.walk[3],72,10,{WALK:'1',FIRST:'1'}],
  'arco-return':[-344,-29.5,261,12,{WALK:'1',FIRST:'1'}],
  start:[-359.8,-27.1,82,-12,{WALK:'1'}],
  sunset:[-359.8,-27.1,82,-12,{WALK:'1',SUNSET:'1'}],
  skyline:[-359.8,-27.1,82,-14,{CAMERA_HEIGHT:'66'}],
  facade:[-361.4,-24.95,40,4,{CAMERA_HEIGHT:'5.5'}],
  bookshop:[-358.86,-28.97,164.86,-5,{WALK:'1',FIRST:'1'}],
  'bookshop-room':[-357.42,-23.67,164.86,-9,{WALK:'1',FIRST:'1'}],
  cafe:[-356.14,-28.48,351.37,-6.3,{WALK:'1'}],
  'cafe-room':[-355.15,-31.83,330,-10,{WALK:'1',FIRST:'1'}],
  'minho-lounge':[1998.71,1050.30,37.6,-10,{WALK:'1',FIRST:'1'}],
  'bragaparque-gallery':[1559.32,-827.21,196,31,{WALK:'1',FIRST:'1'}],
  'nova-cove':[-425.52,-3196.81,153.42,25,{WALK:'1',FIRST:'1'}],
  'bragaparque-seats':[1530.55,-806.71,37.16,-9,{WALK:'1',FIRST:'1'}],
  'minho-dining':[1989.91,1015.74,211.62,-12,{WALK:'1',FIRST:'1'}],
  'bragashopping-cafe':[230.10,-252.23,-50.43,-13,{WALK:'1',FIRST:'1'}],
  'bragashopping-market':[201.67,-334.28,-4.43,-4,{WALK:'1',FIRST:'1'}],
  'bragashopping-west':[212.97,-292.03,265.57,-3,{WALK:'1',FIRST:'1'}],
  'bragashopping-rear':[200.82,-345.25,-4.43,-4,{WALK:'1',FIRST:'1'}],
  // Flight heights are relative to the survey grade beneath the upper floor.
  'nova-terrace':[-369.91,-3205.05,111.42,-4,{CAMERA_HEIGHT:'10.84',FIRST:'1'}],
  bridge:[796.25,109.875,0,0,{AERIAL:84}],
  'central-ramp':[185,-188.9,266,-5,{WALK:'1',FIRST:'1',LOWER:'1'}],
  'central-bend':[157,-164,161,-6,{WALK:'1',FIRST:'1',LOWER:'1'}],
  'central-night':[202,-54,156,-4,{WALK:'1',FIRST:'1',LOWER:'1',NIGHT:'1'}],
  tunnel:[793,111.8,62.45,-5,{WALK:'1',FIRST:'1',LOWER:'1'}],
  drive:[route.x,route.z,0,0,{DRIVE:'6'}]
}

export function captureOptions(argv,env=process.env){
  const args=[...argv]
  const file=args.findIndex(a=>a==='--edits'||a.startsWith('--edits='))
  let edits
  if(file!==-1){
    edits=args[file]==='--edits'?args.splice(file,2)[1]:args.splice(file,1)[0].slice(8)
    if(!edits||edits.startsWith('--')) throw Error('Supply an exported JSON file after --edits.')
  }
  const backendFlag=args.findIndex(a=>a==='--backend'||a.startsWith('--backend='))
  let backend
  if(backendFlag!==-1){
    backend=args[backendFlag]==='--backend'?args.splice(backendFlag,2)[1]:args.splice(backendFlag,1)[0].slice(10)
    if(backend!=='webgpu'&&backend!=='webgl') throw Error('Choose --backend webgpu or webgl.')
  }
  const index=args.findIndex(a=>a==='--preset'||a.startsWith('--preset='))
  let name
  if(index!==-1){
    const flag=args[index]
    name=flag==='--preset'?args.splice(index,2)[1]:args.splice(index,1)[0].slice(9)
    if(!Object.hasOwn(presets,name)) throw Error('Unknown remake preset. Use --list for names.')
    const [x,z,heading,pitch,settings]=presets[name]
    args.unshift('--at',x+','+z,'--heading',String(heading),'--pitch',String(pitch))
    if(settings.AERIAL) args.unshift('--aerial',String(settings.AERIAL))
    env={ACTIVITY:'off',...settings}
  }
  const defaultPath=name?'../.cache/remake/presets/'+name+'.png':'../.cache/remake/view.png'
  const opts=parseArgs(['--out',defaultPath,...args])
  const {x,z}=opts
  assert(inside(x,z),'Position outside prototype')
  const y=opts.aerial?opts.aerial/(2*Math.tan(57*Math.PI/360)):Number(env.CAMERA_HEIGHT||39)
  assert(y<=80&&y>=1.7,'Choose a camera height of 1.7–80 m or an aerial span of 5–86.8 m')
  const params=new URLSearchParams({x,z,...(env.WALK==='1'&&!opts.aerial?{}:{y}),heading:opts.heading,pitch:opts.aerial?-90:opts.pitch,...(opts.hud?{}:{clean:1})})
  if(env.DRIVE){
    const route=drives[Number(env.DRIVE)-1]
    assert.ok(route&&Math.hypot(x-route.x,z-route.z)<2,'Use the selected driving start')
    params.set('drive',env.DRIVE)
  }
  // Debug: spawn in the Ria at an arbitrary spot (?car=x,z,heading in viewer.ts).
  if(env.CAR) params.set('car',env.CAR)
  if(env.ACTIVITY) params.set('activity',env.ACTIVITY)
  if(env.FIRST==='1') params.set('first','1')
  if(env.LOWER==='1') params.set('lower','1')
  if(env.NIGHT==='1') params.set('night','1')
  if(env.SUNSET==='1') params.set('sunset','1')
  const chosenBackend=backend??env.BACKEND
  if(chosenBackend==='webgl') params.set('backend','webgl')
  else if(chosenBackend&&chosenBackend!=='webgpu') throw Error('Choose --backend webgpu or webgl.')
  return {opts,params,name,edits}
}
