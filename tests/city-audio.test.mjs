import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {world as w} from './world.mjs';
import {CityAudio,ground,surroundings} from '../src/game/cityAudio.js';
import {ASPHALT,SETTS,GRAVEL} from '../src/world/paving.js';
import {point,parkingLevel,parkingY} from '../src/world/sites/bragaParque.js';

test('city recordings and all step variants are present in the offline game',()=>{
  const html=readFileSync('index.html','utf8');
  const files=readdirSync('assets/city');
  for(const name of ['asphalt','stone','grass','gravel','indoor']){
    for(let i=0;i<4;i++)assert.ok(files.includes(name+i+'.ogg'));
  }
  for(const name of files){
    const data=readFileSync('assets/city/'+name);
    assert.equal(data.toString('ascii',0,4),'OggS');
    assert.ok(html.includes(data.toString('base64')),name);
  }
});

test('paving takes precedence over underlying grass and interiors override paving',()=>{
  const groundAt=type=>ground({paving:{typeAt:()=>type},areas:{query:()=>[
    {kind:3,rings:[[-1,-1,1,-1,1,1,-1,1]]}
  ]}},0,0);
  assert.equal(groundAt(ASPHALT),'asphalt');
  assert.equal(groundAt(SETTS),'stone');
  assert.equal(groundAt(GRAVEL),'gravel');
  assert.equal(groundAt(-1),'grass');
  assert.equal(ground(w,178,-154,true),'indoor');
});

test('Arcada terraces, fountains, construction, garages and tunnel levels use map locations',()=>{
  const plaza=surroundings(w,{x:139,z:-152,y:10});
  assert.ok(plaza.cafe>.9&&plaza.water>.25&&plaza.church>.8);
  assert.ok(surroundings(w,{x:1365,z:708,y:0}).works>.9);
  const tunnel={x:-351.6,z:-363.65,level:0,y:-9.4};
  assert.ok(surroundings(w,tunnel).tunnel);
  assert.ok(!surroundings(w,{...tunnel,level:null}).tunnel);
  assert.ok(surroundings(w,{...point(126,0,parkingLevel),y:parkingY}).garage);
});

function mix(){
  const p={x:139,y:10,z:-152,level:null,spec:{},speed:10};
  const game={w,driver:{position:p},weather:{rain:1},data:{clock:719.99},visits:{},traffic:{people:[]},
    camera:{matrixWorld:{elements:[1,0,0]}}};
  const calls=[],levels={},param={setTargetAtTime(){}};
  const city=Object.assign(Object.create(CityAudio.prototype),{
    timers:new Map(),cars:new WeakMap(),rand:()=>.1,send:{gain:param},outside:{frequency:param},
    loop:(name,gain)=>{levels[name]=gain},play:(name,gain)=>{if(gain>0)calls.push(name)}
  });
  return {game,p,city,calls,levels};
}

test('rain follows shelter and cabin, hourly bells fire once and streets quieten overnight',()=>{
  const {game,city,levels,calls}=mix();
  city.update(game,0);
  const noon=levels.highway;
  assert.ok(levels.rain>0&&!levels.glass);
  game.data.clock=720;
  city.update(game,1);city.update(game,2);
  assert.deepEqual(calls,['bell']);
  game.driver.driving=true;
  city.update(game,3);
  assert.ok(levels.glass>0&&levels.roof>0&&levels.cabin>0);
  game.driver.driving=false;game.visits.room={};
  city.update(game,4);
  assert.ok(!levels.rain&&!levels.highway&&!levels.fountain&&levels.roof>0);
  game.visits.room=null;game.data.clock=60;game.weather.rain=0;
  city.update(game,5);
  assert.ok(levels.highway<noon&&!levels.rain&&!levels.roof);
});

test('traffic cues are tied to changes in speed, obstruction and crossing a bump',()=>{
  const {city,calls,game,p}=mix();
  const v={spec:{},speed:0};
  city.vehicle(v,5,0,0);
  v.speed=3;city.vehicle(v,5,0,.2);
  v.speed=0;v.braking=true;city.vehicle(v,5,0,.4);
  v.stuck=3.1;city.vehicle(v,5,0,.6);city.vehicle(v,5,0,.7);
  game.driver.driving=true;
  Object.assign(p,{x:2279.3,z:-857.8});
  city.update(game,1);city.update(game,2);
  assert.deepEqual(calls,['engine','brake','horn','suspension']);
});
