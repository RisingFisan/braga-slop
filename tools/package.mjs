// Build an offline game with its reproducible source and local map assets.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {zipSync,unzipSync} from 'fflate';
import {loadWorld} from './snapshot.mjs';
import {placesFor} from '../src/world/places.js';
import {guide} from './guide.mjs';

const root='Braga-Open-City';
const world=loadWorld();
writeFileSync('LANDMARKS.md',guide(placesFor(world),world));

const files={};
function add(path){
  const buf=readFileSync(path);
  files[root+'/'+path]=[buf,{level:path.endsWith('.gz')?0:7}];
}
function collect(path){
  const dir=readdirSync(path,{withFileTypes:true});
  for(const entry of dir){
    if(entry.name==='__pycache__'||entry.name.startsWith('.')||entry.name.endsWith('.pyc'))continue;
    const file=path+'/'+entry.name;
    if(entry.isDirectory())collect(file);
    else if(entry.isFile())add(file);
  }
}
for(const path of ['src','tools','tests','verification','assets','hd','licenses'])collect(path);
for(const file of ['index.html','.gitignore','package.json','package-lock.json',...readdirSync('.').filter(s=>s.endsWith('.md')&&s!=='AGENTS.md')])add(file);
const archive=zipSync(files),check=unzipSync(archive);
for(const [path,[bytes]] of Object.entries(files)){
  if(!bytes.equals(check[path]))throw Error('Release verification failed for '+path);
}
writeFileSync(root+'.zip',archive);
console.log('Verified '+Object.keys(files).length+' files in '+root+'.zip ('+(archive.length/1048576).toFixed(2)+' MiB).');

