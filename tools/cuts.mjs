// Match the exact procedural approach geometry when cutting the street decks.
// Called only at data preparation time. No game code fetches data at runtime.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {World} from '../src/world.js';
const city=JSON.parse(gunzipSync(readFileSync('assets/city.json.gz')));
const h=new Int16Array(Uint8Array.from(readFileSync('assets/elevation.bin')).buffer);
const world=new World(city,h);
const edge=(p,sign)=>[p.x+sign*p.half*p.rx,p.z+sign*p.half*p.rz];
const cuts=[],access=[];
const exclude=new Set([144904078,144904083]); // Separate elevated hospital forecourt.
for(const route of world.infra.routes){
  for(const s of route.segments){
    if(!route.rail&&!route.underDeck&&!exclude.has(route.osm)
       &&(s.open||!s.bore&&Math.min(s.a.delta,s.b.delta)<3.15)){
      access.push([s.a.x,s.a.z,s.b.x,s.b.z,Math.max(route.walk?1.09:1.824,Math.min(s.a.half,s.b.half)+.162)]);
    }
    if(s.open)cuts.push([edge(s.a,-1),edge(s.a,1),edge(s.b,1),edge(s.b,-1)]);
  }
}
process.stdout.write(JSON.stringify({cuts,access,ground:world.roads.filter(r=>r.underDeck).map(r=>r.index)}));

