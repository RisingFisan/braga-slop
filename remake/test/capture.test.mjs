import assert from 'node:assert/strict'
import test from 'node:test'
import {captureOptions,presets} from '../capture-options.mjs'

test('named captures isolate shell settings and keep separate outputs',()=>{
  for(const name of Object.keys(presets)){
    const args=['--preset',name]
    const clean=captureOptions(args,{})
    assert.deepEqual(captureOptions(args,{DRIVE:'2',SUNSET:'1',CAMERA_HEIGHT:'99',FIRST:'1',ACTIVITY:'stress'}),clean)
    assert.equal(clean.opts.out,'../.cache/remake/presets/'+name+'.png')
    assert.equal(clean.params.get('activity'),'off')
  }
  const {opts,params}=captureOptions(['--preset=cafe','--hud','--out','custom.png','--heading','90'])
  assert.equal(opts.out,'custom.png')
  assert.equal(opts.heading,90)
  assert(!params.has('clean')&&!params.has('y'))
})
test('manual walking captures retain shell settings and reject invalid views',()=>{
  const args=['--at','-356,-28']
  const {params}=captureOptions(args,{WALK:'1',FIRST:'1'})
  assert(!params.has('y')&&params.has('first'))
  assert.throws(()=>captureOptions(args,{DRIVE:'6'}),/driving start/)
  assert.throws(()=>captureOptions(['--preset','missing']),/Unknown remake preset/)
  assert.throws(()=>captureOptions([...args,'--aerial','124'],{}),/aerial span/)
})
