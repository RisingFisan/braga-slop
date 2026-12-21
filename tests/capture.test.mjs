import test from 'node:test';
import assert from 'node:assert/strict';
import {HELP, parseArgs, parseSize, parseTime, normaliseHeading, slugify} from '../tools/capture.mjs';

test('capture help lists ground, aerial and orbit modes and the 1280x720 default',()=>{
  assert.match(HELP,/--aerial/);
  assert.match(HELP,/--orbit/);
  assert.match(HELP,/1280x720/);
  assert.match(HELP,/--at <x,z>/);
});

test('capture parses default ground view and minimum validation resolution',()=>{
  const opts=parseArgs(['--at','-553.1,849.1']);
  assert.deepEqual([opts.x,opts.z],[ -553.1,849.1 ]);
  assert.equal(opts.mode,'ground');
  assert.equal(opts.heading,0);
  assert.equal(opts.pitch,0);
  assert.equal(opts.fov,55);
  assert.equal(opts.time,'13:00');
  assert.equal(opts.timeMinutes,780);
  assert.equal(opts.size,'1280x720');
  assert.deepEqual([opts.sizeWidth,opts.sizeHeight],[1280,720]);
  assert.equal(opts.sizeWidth>=1280&&opts.sizeHeight>=720,true);
  assert.equal(opts.hud,false);
  assert.ok(opts.out.includes('.cache'));
  assert.ok(opts.out.endsWith('.png'));
});

test('capture parses positional coordinates, = forms, orbit and aerial options',()=>{
  const orbit=parseArgs([
    '-553.1','849.1','--heading=-90','--pitch','3.5','--fov','80',
    '--size','1600x900','--time','9:05','--orbit','24','--out','.cache/custom.png','--hud'
  ]);
  assert.deepEqual([orbit.x,orbit.z],[ -553.1,849.1 ]);
  assert.equal(orbit.mode,'orbit');
  assert.equal(orbit.orbit,24);
  assert.equal(orbit.heading,270);
  assert.equal(orbit.pitch,3.5);
  assert.equal(orbit.fov,80);
  assert.equal(orbit.time,'09:05');
  assert.deepEqual([orbit.sizeWidth,orbit.sizeHeight],[1600,900]);
  assert.equal(orbit.hud,true);
  assert.equal(orbit.out,'.cache/custom.png');

  const aerial=parseArgs(['--at=2169.8,878.7','--aerial=40']);
  assert.equal(aerial.mode,'aerial');
  assert.equal(aerial.aerial,40);
  assert.deepEqual([aerial.x,aerial.z],[2169.8,878.7]);
  assert.throws(()=>parseArgs(['--at','1,2','--aerial','40','--orbit','10']),/not both/);
});

test('capture rejects invalid options and missing targets',()=>{
  assert.throws(()=>parseArgs([]),/Give a target position/);
  assert.throws(()=>parseArgs(['--at','nope']),/Could not read --at/);
  assert.throws(()=>parseArgs(['--at','1,2','--pitch','91']),/between -80 and 80/);
  assert.throws(()=>parseArgs(['--at','1,2','--fov','5']),/between 10 and 120/);
  assert.throws(()=>parseArgs(['--at','1,2','--size','300x300']),/between 320x320/);
  assert.throws(()=>parseArgs(['--at','1,2','--time','25:00']),/between 00:00 and 23:59/);
  assert.throws(()=>parseArgs(['--at','1,2','--heading','north']),/must be a number/);
  assert.throws(()=>parseArgs(['--at','1,2','--orbit','1']),/between 2 and 2000/);
  assert.throws(()=>parseArgs(['--at','1,2','--aerial','2']),/between 5 and 1200/);
  assert.throws(()=>parseArgs(['--at','1,2','--place','x']),/Unknown option/);
  assert.throws(()=>parseArgs(['1','2','--at','1,2']),/not both/);
});

test('capture helpers normalise headings, sizes, times and slugs',()=>{
  assert.equal(normaliseHeading(-90),270);
  assert.equal(normaliseHeading(725),5);
  assert.deepEqual(parseSize('1920x1080'),{width:1920,height:1080,text:'1920x1080'});
  assert.equal(parseTime('13:00'),780);
  assert.equal(slugify('Roundabout 1, Área'),'roundabout-1-area');
});

test('graphics comparison captures validate presets and weather',()=>{
  const args=['--at','-376,-27','--weather','rain','--preset'];
  const opts=parseArgs([...args,'ultra']);
  assert.deepEqual([opts.weather,opts.preset],['rain','ultra']);
  assert.throws(()=>parseArgs([...args,'bad']),/Unknown preset/);
  assert.throws(()=>parseArgs(['--weather','bad']),/Unknown weather/);
});

test('aerial depth precision separates the road and kerb at the TecMaia merge',()=>{
  const opts=parseArgs(['--tecmaia','--at','8038.29,86.55','--aerial','48']);
  const depth=opts.aerial*1.5;
  // A 24-bit perspective depth buffer must resolve the 6 mm gap.
  assert.ok(depth*depth/(opts.aerialNear*2**24)<.006);
  assert.ok(opts.aerialNear<depth*.1);
  assert.equal(parseArgs(['--at','0,0','--orbit','10']).aerialNear,undefined);
});

test('campus captures select TecMaia explicitly',()=>{
  assert.equal(parseArgs(['--tecmaia','--at','8016,53']).region,'tecmaia');
});
