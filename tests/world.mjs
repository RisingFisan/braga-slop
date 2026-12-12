import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {World} from '../src/world.js';
import {placesFor} from '../src/places.js';
import {Router} from '../src/navigation.js';
import {distance,mix} from '../src/math.js';

const asset=name=>readFileSync(new URL('../assets/'+name,import.meta.url));
const city=JSON.parse(gunzipSync(asset('city.json.gz')));
const h=new Int16Array(Uint8Array.from(asset('elevation.bin')).buffer);
export const world=new World(city,h);
export const places=placesFor(world);
export const place=id=>places.find(l=>l.id===id);
export const router=new Router(world);
export function obstruction(path,car,maxSpacing){
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],n=Math.max(1,Math.ceil(distance(a,b)/maxSpacing));
    for(let j=0;j<=n;j++){
      const x=mix(a.x,b.x,j/n),z=mix(a.z,b.z,j/n);
      if(!world.blocked(x,z,car?1.03:.31)&&!world.water(x,z))continue;
      const road=Number.isInteger(b.level)&&world.infra.pick(x,z,b.level);
      if(!road||Math.abs(road.delta)<=1.05||road.dist>road.width-(car?1.03:.31)||road.margin>.12)return [x,z];
    }
  }
  return null;
}
export function simulatedCar(spec){
  return {
    spec,x:0,z:0,a:0,speed:0,slide:0,steer:0,mileage:0,
    set(x,z,a){Object.assign(this,{x,z,a,level:undefined,speed:0,slide:0,steer:0})}
  };
}
