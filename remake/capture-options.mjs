import {inside} from './dist/district.js'
import {drives} from './dist/drive.js'
import {parseArgs} from '../tools/capture.mjs'
import assert from 'node:assert/strict'

const route=drives[5]
export const presets={
  start:[-359.8,-27.1,82,-12,{WALK:'1'}],
  sunset:[-359.8,-27.1,82,-12,{WALK:'1',SUNSET:'1'}],
  skyline:[-359.8,-27.1,82,-14,{CAMERA_HEIGHT:'66'}],
  facade:[-361.4,-24.95,40,4,{CAMERA_HEIGHT:'5.5'}],
  bookshop:[-358.86,-28.97,164.86,-5,{WALK:'1',FIRST:'1'}],
  'bookshop-room':[-357.42,-23.67,164.86,-9,{WALK:'1',FIRST:'1'}],
  cafe:[-356.14,-28.48,351.37,-6.3,{WALK:'1'}],
  'cafe-room':[-355.15,-31.83,330,-10,{WALK:'1',FIRST:'1'}],
  bridge:[796.25,109.875,0,0,{AERIAL:84}],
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
  if(env.ACTIVITY) params.set('activity',env.ACTIVITY)
  if(env.FIRST==='1') params.set('first','1')
  if(env.LOWER==='1') params.set('lower','1')
  if(env.SUNSET==='1') params.set('sunset','1')
  const chosenBackend=backend??env.BACKEND
  if(chosenBackend==='webgl') params.set('backend','webgl')
  else if(chosenBackend&&chosenBackend!=='webgpu') throw Error('Choose --backend webgpu or webgl.')
  return {opts,params,name,edits}
}
