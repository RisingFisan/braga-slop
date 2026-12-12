// Final step for city data so a single adapted database stays downloadable.
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
const cityPath=new URL('../assets/city.json.gz',import.meta.url);
const services=JSON.parse(gunzipSync(readFileSync(new URL('../assets/services.json.gz',import.meta.url))));
const city=JSON.parse(gunzipSync(readFileSync(cityPath)));
city.services=services;
writeFileSync(cityPath,gzipSync(JSON.stringify(city),{level:7}));
console.log('Added',services.length,'service locations to the city');
