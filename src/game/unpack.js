import {gunzipSync, strFromU8} from 'fflate';
import {World} from '../world/world.js';

function readPacked(s) {
  const b=atob(s);
  const bytes=new Uint8Array(b.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=b.charCodeAt(i);
  return gunzipSync(bytes);
}
export function unpack() {
  const city=JSON.parse(strFromU8(readPacked(document.getElementById('city').textContent.trim())));
  const h=readPacked(document.getElementById('heights').textContent.trim());
  return new World(city,new Int16Array(h.buffer,h.byteOffset,h.length/2));
}
