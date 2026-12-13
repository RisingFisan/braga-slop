import {test} from 'node:test';
import assert from 'node:assert/strict';
import {world,places,place} from './world.mjs';
import {Gazetteer} from '../src/ui/gazetteer.js';
import {contracts} from '../src/jobs/contracts.js';
import {profile} from '../src/progress/profile.js';
import {Language} from '../src/ui/language.js';
import {siteNotes,jobNotes} from '../src/ui/portuguese.js';
const jobs=contracts(places,world),data=profile(null);
const lang=new Language(data,places,jobs),dir=new Gazetteer(world,places,lang);
test('all site descriptions, job dialogue, goals and actions have European Portuguese text',()=>{
  assert.equal(lang.text('Options'),'Options');data.language='pt';
  for(let p of places){
    assert.ok(siteNotes[p.id]);
    assert.equal(lang.text(p.info),siteNotes[p.id]);
    assert.notEqual(lang.text(p.category),p.category);
  }
  for(const j of jobs){
    assert.ok(jobNotes[j.id]);
    for(const s of [j.intro,j.name,j.finish,...j.steps.flatMap(s=>[s.action,s.goal])].filter(Boolean)){
      assert.notEqual(lang.text(s),s);
    }
  }
  data.language='en';
});
test('map search accepts accents, aliases and Portuguese street names',()=>{
  const results={ 'Sé de Braga':'se','Braga cathedral':'se','Se de braga':'se','Bom Jesus':'bom',
    'Pedreira':'stadium','hot lap':'circuit','Arch':'arco','university':'campus','Dona Chica':'chica',
    'Santa Barbara':'garden','railway station':'station','Ponte do Prado':'prado'};
  for(const [query,id] of Object.entries(results)){
    const first=dir.search(query,place('arco'))[0];assert.equal(first?.id,id,query);
  }
  assert.equal(dir.search('',place('se')).length,places.length);
  for(const name of ['Rua do Souto','Avenida 31 de Janeiro','Rua de São Victor']){
    const first=dir.search(name,place('se'))[0];
    assert.equal(first.name,name);assert.equal(first.category,'Street');
    assert.equal(dir.find(first.id),first);
  }
  assert.ok(dir.streetList.length>2600);
  for(const s of dir.streetList){
    assert.ok(!world.blocked(s.x,s.z,.4)&&!world.water(s.x,s.z),s.name);
  }
});
