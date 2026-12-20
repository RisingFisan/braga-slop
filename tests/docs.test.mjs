import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {world,places} from './world.mjs';
import {contracts} from '../src/jobs/contracts.js';
import {Gazetteer} from '../src/ui/gazetteer.js';
import {streetParking,parkingRings} from '../src/scenery/streetparking.js';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {setupSantaCruz} from '../src/streets/santacruz/santacruz.js';
import {guide} from '../tools/guide.mjs';
import {TILE} from '../src/world/spatial.js';
import {PRESETS} from '../src/settings/graphics.js';
import {LEAD_SECONDS,LEAD_METRES} from '../src/city/streaming.js';

const read=name=>readFileSync(name,'utf8');
const present=name=>existsSync(name);
const count=(text,re,label)=>{
  const match=text.match(re);
  assert.ok(match,label+' is missing');
  return match.slice(1).map(value=>Number(value.replaceAll(',','')));
};
const dedicated=service=>service.kind==='hotel'||service.kind==='gym';
const sites=setupLandmarks(world);
const parking=streetParking(world);
const slots=[...parking.cells.values()].flat();
const services=world.services;
const hotelGyms=services.filter(dedicated);

test('README inventory matches the packed snapshot',{skip:!present('README.md')},()=>{
  const text=read('README.md');
  const [streets,food,serviceCount]=count(text,/Its ([\d,]+) searchable streets, ([\d,]+) food and grocery entries and ([\d,]+) service locations/,'README inventory');
  const [fuel,gyms,stays]=count(text,/service directory has ([\d,]+) filling stations, ([\d,]+) gyms and ([\d,]+) lodging venues/,'README services');
  const [destinations,jobs]=count(text,/lists all ([\d,]+) destinations and ([\d,]+) jobs/,'README guide count');
  assert.equal(streets,new Gazetteer(world,places,'en').streetList.length);
  assert.equal(food,world.businesses.length);
  assert.equal(serviceCount,services.length);
  assert.deepEqual([fuel,gyms,stays],[
    services.filter(s=>s.kind==='fuel').length,
    services.filter(s=>s.kind==='gym').length,
    services.filter(s=>s.kind==='hotel').length,
  ]);
  assert.deepEqual([destinations,jobs],[places.length,contracts(places,world).length]);
  const area=Math.round((world.bounds[2]-world.bounds[0])*(world.bounds[3]-world.bounds[1])/1e6);
  assert.equal(area,157);
  assert.match(text,new RegExp('about '+area+' km'));
});

test('business guide counts match the directory',{skip:!present('BUSINESSES.md')},()=>{
  const text=read('BUSINESSES.md');
  const [outlets,approaches]=count(text,/contains ([\d,]+) named outlets at ([\d,]+) public approaches/,'business inventory');
  const [shopfronts]=count(text,/places ([\d,]+) shopfronts/,'shopfront count');
  const [freestanding]=count(text,/uses ([\d,]+) small freestanding shops/,'freestanding count');
  const [other]=count(text,/other ([\d,]+) listings/,'hub count');
  assert.equal(outlets,world.businesses.length);
  assert.equal(approaches,new Set(world.businesses.map(b=>b.tx+','+b.tz)).size);
  assert.equal(shopfronts,world.businesses.filter(b=>!b.hub&&!b.proxy).length);
  assert.equal(freestanding,world.businesses.filter(b=>b.proxy).length);
  assert.equal(other,world.businesses.filter(b=>b.hub).length);
  assert.equal(shopfronts+freestanding+other,outlets);
});

test('service guide counts and table match the directory',{skip:!present('SERVICES.md')},()=>{
  const text=read('SERVICES.md');
  const [total]=count(text,/It has ([\d,]+) destinations/,'service total');
  const [hotelGymCount,dedicatedCount]=count(text,/Of the ([\d,]+) hotel and fitness destinations, ([\d,]+) have a dedicated span/,'dedicated count');
  const [pumps]=count(text,/the ([\d,]+) pump positions/,'pump count');
  assert.equal(total,services.length);
  assert.equal(hotelGymCount,hotelGyms.length);
  assert.equal(dedicatedCount,hotelGyms.filter(s=>s.width>=2.73).length);
  assert.equal(pumps,services.reduce((sum,s)=>sum+(s.pumps?.length||0),0));
  const table=[...text.matchAll(/^\| (Hotels and lodgings|Fitness|Fuel) \| ([\d,]+) \|/gm)];
  assert.equal(table.length,3);
  const rows=Object.fromEntries(table.map(row=>[row[1],Number(row[2].replaceAll(',',''))]));
  assert.deepEqual(rows,{
    'Hotels and lodgings':services.filter(s=>s.kind==='hotel').length,
    Fitness:services.filter(s=>s.kind==='gym').length,
    Fuel:services.filter(s=>s.kind==='fuel').length,
  });
  assert.equal(rows['Hotels and lodgings']+rows.Fitness+rows.Fuel,total);
});

test('parking guide totals match the surveyed rows',{skip:!present('PARKING.md')},()=>{
  const text=read('PARKING.md');
  const [spaces,rows,streets]=count(text,/has ([\d,]+) usable spaces in ([\d,]+) rows on ([\d,]+) streets/,'parking summary');
  assert.equal(spaces,slots.length);
  assert.equal(rows,parkingRings().length);
  assert.equal(streets,new Set(slots.map(s=>s.row.street)).size);
  const table=[...text.matchAll(/^\| ([^|]+) \| ([\d,]+) \|/gm)].filter(row=>row[1]!=='Street');
  assert.equal(table.length,streets);
  assert.equal(table.reduce((sum,row)=>sum+Number(row[2].replaceAll(',','')),0),spaces);
});

test('Santa Cruz guide counts match the built street',{skip:!present('SANTACRUZ.md')},()=>{
  setupSantaCruz(world,sites);
  const text=read('SANTACRUZ.md');
  const [metres]=count(text,/([\d.]+) metres in the local projection/,'Santa Cruz length');
  const [buildings]=count(text,/The ([\d,]+) buildings/,'Santa Cruz buildings');
  const [carSpaces]=count(text,/The ([\d,]+) car spaces/,'Santa Cruz parking');
  assert.ok(Math.abs(metres-849.97)<.02);
  assert.equal(buildings,world.allBuildings.filter(h=>h.cruz).length);
  assert.equal(carSpaces,[...parking.cells.values()].flat().filter(q=>q.row.street==='Rua Nova de Santa Cruz').length);
});

test('infill guide count and area match the packed suffix',{skip:!present('INFILL.md')},()=>{
  const text=read('INFILL.md');
  const [buildings,area]=count(text,/yielded ([\d,]+) additional buildings covering ([\d,]+) m/,'infill summary');
  const city=JSON.parse(gunzipSync(readFileSync('assets/city.json.gz')));
  assert.equal(buildings,city.infill.count);
  const records=city.buildings.slice(-city.infill.count);
  let squareMetres=0;
  for(const record of records)for(const ring of record[4]||[]){
    let twice=0;
    for(let i=0;i<ring.length;i+=2){
      const j=(i+2)%ring.length;
      twice+=ring[i]*ring[j+1]-ring[j]*ring[i+1];
    }
    squareMetres+=Math.abs(twice/2)/100;
  }
  assert.equal(area,Math.round(squareMetres));
});

test('graphics guide values match the shipped presets and streaming constants',{skip:!present('GRAPHICS.md')},()=>{
  const text=read('GRAPHICS.md');
  const [potato]=count(text,/\*\*Potato\*\* uses .*?(\d+)% render resolution/,'potato preset');
  const [ultra]=count(text,/\*\*Ultra\*\* uses (\d+)% render resolution/,'ultra preset');
  assert.deepEqual([potato,ultra],[Math.round(PRESETS.potato.renderScale*100),PRESETS.ultra.renderScale*100]);
  const [low]=count(text,/\*\*Low\*\* uses standard world detail, (\d+)% render resolution/,'low preset');
  const [balanced]=count(text,/\*\*Balanced\*\* keeps high world detail at (\d+)% render resolution/,'balanced preset');
  const [high]=count(text,/\*\*High\*\* uses high world detail, (\d+)% render resolution/,'high preset');
  assert.deepEqual([low,balanced,high],[PRESETS.low.renderScale*100,PRESETS.balanced.renderScale*100,PRESETS.high.renderScale*100]);
  assert.match(text,new RegExp('Each '+TILE+' m tile'));
  assert.match(text,new RegExp('over the next '+LEAD_SECONDS+' seconds, up to '+LEAD_METRES+' m ahead'));
});

test('the landmark guide is generated from the live places and jobs',{skip:!present('LANDMARKS.md')},()=>{
  assert.equal(read('LANDMARKS.md'),guide(places,world));
});

test('every local markdown link resolves',()=>{
  for(const file of readdirSync('.').filter(name=>name.endsWith('.md'))){
    const text=read(file);
    for(const match of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)){
      const target=match[1].trim().replace(/^<|>$/g,'');
      if(/^(?:https?:|mailto:|#|www\.)/.test(target))continue;
      const path=decodeURI(target.split('#')[0]);
      if(!path)continue;
      assert.ok(existsSync(resolve(path)),file+' links to missing '+path);
    }
  }
});

test('every npm script named in the docs exists',()=>{
  const scripts=Object.keys(JSON.parse(read('package.json')).scripts||{});
  for(const file of readdirSync('.').filter(name=>name.endsWith('.md'))){
    const text=read(file);
    for(const match of text.matchAll(/npm run ([a-zA-Z0-9:_-]+)/g)){
      assert.ok(scripts.includes(match[1]),file+' names missing script '+match[1]);
    }
  }
});
