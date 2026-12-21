import {gunzipSync, strFromU8} from 'fflate';
import {World} from '../world/world.js';
import {decode} from '../render/scans.js';

function readPacked(s) {
  return gunzipSync(decode(s));
}
export function unpack() {
  const city=JSON.parse(strFromU8(readPacked(document.getElementById('city').textContent.trim())));
  const h=readPacked(document.getElementById('heights').textContent.trim());
  return new World(city,new Int16Array(h.buffer,h.byteOffset,h.length/2));
}
