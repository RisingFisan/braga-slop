import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, writeFileSync, rmSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {
  HELP, parseArgs, toLatLon, fromLatLon, bboxAround,
  selectCandidates, findToken
} from '../tools/mapillary.mjs';
import {geoToGame} from '../tools/compare.mjs';

test('mapillary help and coordinate conversions match the game projection',()=>{
  assert.match(HELP,/--at <x,z>/);
  assert.match(HELP,/extract_pano\.py/);
  for(const [x,z] of [[0,0],[-553.1,849.1],[2169.8,878.7],[3423.3,-1427.6]]){
    const {lat,lon}=toLatLon(x,z);
    const back=fromLatLon(lat,lon);
    assert.ok(Math.abs(back.x-x)<1e-6&&Math.abs(back.z-z)<1e-6);
    const game=geoToGame(lat,lon);
    assert.ok(Math.abs(game.x-x)<.01&&Math.abs(game.z-z)<.01);
  }
  const box=bboxAround(41.55,-8.425,80).split(',').map(Number);
  assert.equal(box.length,4);
  assert.ok(box[0]<-8.425&&box[2]>-8.425&&box[1]<41.55&&box[3]>41.55);
  assert.ok(existsSync('tools/extract_pano.py'),'committed pano extractor exists');
});

test('mapillary parses game coordinates and lat/lon options',()=>{
  const game=parseArgs(['--at','-553.1,849.1','--radius','80','--kind','pano','--limit','4']);
  assert.equal(game.target.source,'game');
  assert.ok(Math.abs(game.target.x+553.1)<1e-6&&Math.abs(game.target.z-849.1)<1e-6);
  assert.equal(game.radius,80);
  assert.equal(game.kind,'pano');
  assert.equal(game.limit,4);
  assert.equal(game.download,true);

  const geo=parseArgs(['--lat','41.55','--lon','-8.425','--kind=flat','--no-download','--out','.cache/refs/custom']);
  assert.equal(geo.target.source,'geo');
  assert.equal(geo.kind,'flat');
  assert.equal(geo.download,false);
  assert.equal(geo.out,'.cache/refs/custom');
  assert.throws(()=>parseArgs([]),/Give a target/);
  assert.throws(()=>parseArgs(['--at','x']),/Could not read --at/);
  assert.throws(()=>parseArgs(['--at','1,2','--lat','41','--lon','-8']),/not both/);
  assert.throws(()=>parseArgs(['--lat','41']),/both --lat and --lon/);
  assert.throws(()=>parseArgs(['--at','1,2','--kind','video']),/any, pano or flat/);
  assert.throws(()=>parseArgs(['--at','1,2','--limit','1.5']),/integer between 0 and 100/);
  assert.throws(()=>parseArgs(['--at','1,2','--radius','-1']),/between 0 and 20000/);
  assert.throws(()=>parseArgs(['--at','1,2','stray']),/Unexpected argument/);
});

test('candidate selection reports aim, distance, type and newest-first order',()=>{
  const center=toLatLon(0,0);
  const north=toLatLon(0,-10);
  const east=toLatLon(12,0);
  const far=toLatLon(0,-300);
  const images=[
    {id:'old',captured_at:Date.UTC(2018,0,1),compass_angle:180,is_pano:false,
      geometry:{coordinates:[north.lon,north.lat]},thumb_1024_url:'a'},
    {id:'new',captured_at:Date.UTC(2025,8,29),compass_angle:180,is_pano:true,
      geometry:{coordinates:[north.lon,north.lat]},thumb_2048_url:'b'},
    {id:'east',captured_at:Date.UTC(2024,0,1),compass_angle:270,is_pano:false,
      geometry:{coordinates:[east.lon,east.lat]}},
    {id:'far',captured_at:Date.UTC(2026,0,1),compass_angle:0,is_pano:true,
      geometry:{coordinates:[far.lon,far.lat]}}
  ];
  const all=selectCandidates(images,{lat:center.lat,lon:center.lon,radius:80,kind:'any'});
  assert.deepEqual(all.map(r=>r.id),['new','east','old']);
  const newest=all.find(r=>r.id==='new');
  assert.ok(Math.abs(newest.dist-10)<.2);
  assert.equal(newest.pano,true);
  assert.equal(newest.heading,180);
  assert.equal(newest.aim,0);
  assert.equal(newest.date,'2025-09-29');
  assert.ok(Math.abs(newest.gameX)<.2&&Math.abs(newest.gameZ+10)<.2);
  const old=all.find(r=>r.id==='old');
  assert.equal(old.thumb,'a');
  const eastRow=all.find(r=>r.id==='east');
  assert.ok(eastRow.aim<1,'east image aims west towards centre');
  assert.deepEqual(selectCandidates(images,{lat:center.lat,lon:center.lon,radius:80,kind:'pano'}).map(r=>r.id),['new']);
  assert.deepEqual(selectCandidates(images,{lat:center.lat,lon:center.lon,radius:80,kind:'flat'}).map(r=>r.id),['east','old']);
});

test('token lookup reads the file without exposing it and prefers the environment',()=>{
  const dir=mkdtempSync(join(tmpdir(),'boc-token-'));
  try{
    const file=join(dir,'token');
    writeFileSync(file,'MLY|test-secret\n');
    const fromFile=findToken({tokenFile:file},{});
    assert.equal(fromFile,'MLY|test-secret');
    assert.equal(findToken({tokenFile:file},{MAPILLARY_TOKEN:'MLY|env'}),'MLY|env');
    assert.throws(()=>findToken({tokenFile:join(dir,'missing')},{}),/Mapillary token not found/);
  }finally{
    rmSync(dir,{recursive:true,force:true});
  }
});
