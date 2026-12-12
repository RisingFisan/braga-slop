// Build an offline game with its reproducible source and local map assets.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {zipSync,unzipSync} from 'fflate';
import {world,places} from '../tests/world.mjs';
import {contracts} from '../src/jobs.js';

const root='Braga-Open-City';
const sites=places.slice().sort((a,b)=>a.category.localeCompare(b.category,'en')||a.name.localeCompare(b.name,'pt'));
const guide=[
  '# Places and jobs in Braga','',
  'Press M and type a few letters of a place name. Accents are optional. The map shows a public approach or a good viewpoint. Some sites share a destination, including museum collections in historic buildings. This list uses the English game text. Switch to Português in Settings for the local guide.','',
  '## '+sites.length+' destinations','',
  '| Name | Category | What to look for |','| --- | --- | --- |',
  ...sites.map(p=>'| '+p.name+' | '+p.category+' | '+p.info+' |'),'',
  '## Jobs','',
  'Press J to choose a job. Open the map from its card to find the start. The amounts below are first-time payments in game euros. The order and delivery price for Made to order can vary by shop.','',
  '| Name | Activity | Base pay |','| --- | --- | ---: |',
  ...contracts(places,world).map(j=>'| '+j.name+' | '+j.intro+' | €'+j.pay+' |'),'',
  'For the street survey, use M → Streets. Food, cafés, shops, gyms, hotels and filling stations have their own filters.',
  'See [sources and credits](THIRD_PARTY_NOTICES.md) for map and building references.',''
];
writeFileSync('LANDMARKS.md',guide.join('\n'));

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
for(const path of ['src','tools','tests','assets','licenses'])collect(path);
for(const file of ['index.html','.gitignore','package.json','package-lock.json',...readdirSync('.').filter(s=>s.endsWith('.md'))])add(file);
const archive=zipSync(files),check=unzipSync(archive);
for(const [path,[bytes]] of Object.entries(files)){
  if(!bytes.equals(check[path]))throw Error('Release verification failed for '+path);
}
writeFileSync(root+'.zip',archive);
console.log('Verified '+Object.keys(files).length+' files in '+root+'.zip ('+(archive.length/1048576).toFixed(2)+' MiB).');

