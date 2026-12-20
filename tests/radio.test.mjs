import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {stations,nextStation} from '../src/settings/radio.js';
import {profile,save} from '../src/progress/profile.js';

test('radio starts silent, cycles through every station and saves independent volume',()=>{
  let json;
  const store={getItem:()=>json,setItem:(_,s)=>{json=s}};
  const data=profile(store);
  assert.equal(data.radio,'off');
  for(const id of ['classical','pop','lofi','jazz','rock','strings','off']){
    data.radio=nextStation(data.radio).id;
    assert.equal(data.radio,id);
    data.radioVolume=.35;
    save(data,store);
    assert.equal(profile(store).radio,id);
    assert.equal(profile(store).radioVolume,.35);
  }
  save({...data,radio:'unknown',radioVolume:3},store);
  assert.equal(profile(store).radio,'off');
  assert.equal(profile(store).radioVolume,.65);
});

test('each station has five credited recordings and its original tracks embedded offline',()=>{
  const html=readFileSync('index.html','utf8');
  const credits=readFileSync('THIRD_PARTY_NOTICES.md','utf8');
  assert.match(credits,/Kevin MacLeod/);
  assert.match(credits,/creativecommons.org\/licenses\/by\/4\.0\//);
  const seen=new Set();
  let encodedSize=0;
  for(const station of stations.slice(1)){
    assert.equal(station.tracks.length,['classical','pop','lofi'].includes(station.id)?7:5);
    assert.equal(station.tracks.filter(t=>t.artist==='Kevin MacLeod').length,5);
    for(const {file,title,artist} of station.tracks){
      assert.ok(!seen.has(file));seen.add(file);
      const bytes=readFileSync('assets/radio/'+file+'.ogg');
      assert.ok(bytes.includes('OpusHead')&&bytes.length>100000);
      const encoded=bytes.toString('base64');
      encodedSize+=encoded.length;
      assert.ok(html.includes(encoded),title);
      if(artist==='Kevin MacLeod'){
        assert.ok(credits.includes(title)&&credits.includes('isrc='+file));
      }
    }
  }
  assert.ok(encodedSize<=40*1048576);
  const textureSize=readdirSync('hd').filter(name=>/\.(jpg|webp|bc3)$/.test(name))
    .reduce((sum,name)=>sum+4*Math.ceil(statSync('hd/'+name).size/3),0);
  assert.ok(Buffer.byteLength(html)-encodedSize-textureSize<=30*1048576);
});
