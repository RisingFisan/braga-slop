import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {World} from '../remake/shared/world/world.js';

const asset=name=>readFileSync(new URL('../assets/'+name,import.meta.url));

// World unpacks rings and elevation deltas in place. Each caller needs fresh
// inputs, especially the generators that remove a layer before rebuilding it.
export function readSnapshot(){
  const city=JSON.parse(gunzipSync(asset('city.json.gz')));
  const elevation=new Int16Array(Uint8Array.from(asset('elevation.bin')).buffer);
  return {city,elevation};
}

export function loadWorld(){
  const {city,elevation}=readSnapshot();
  return new World(city,elevation);
}
