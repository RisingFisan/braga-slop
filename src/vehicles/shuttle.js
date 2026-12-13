import {Vehicle} from './vehicles.js';
import {BUS,MODELS} from './models.js';
import {setBusRoute} from './bus.js';
import {Batch} from '../render/geometry.js';
import {words} from '../render/lettering.js';
import {S} from '../render/surfaces.js';

// A permanent stop, independent of the ambient traffic pool and Line 43.
export function parkShuttle(scene,w,mat,stop){
  const v=new Vehicle(mat.vehicle||mat.main,MODELS.indexOf(BUS));
  v.doorsOpen=true;
  v.set(stop.x,stop.z,stop.a,w,null);
  setBusRoute(v,'TM',stop.destination);
  if(v.driver)v.driver.visible=true;
  const b=new Batch(),navy=0x143245,mint=0x77edcc;
  // Double-sided destination flag above the kerb, visible over parked cars.
  const [x,z]=stop.sign;
  b.in(x,w.floor(x,z),z,stop.a-Math.PI/2,()=>{
    b.cyl(0,1.66,0,.063,.078,3.36,0x59646c,8);
    b.cyl(0,.12,0,.215,.26,.24,navy,8);
    b.box(0,3.42,0,2.52,1.14,.144,navy);
    b.box(0,4,0,2.52,.083,.15,mint,S.lamp);
    for(const a of [0,Math.PI])b.in(0,0,0,a,()=>{
      words(b,0,3.69,.078,2.1,.19,'SHUTTLE',mint,1,7);
      words(b,0,3.23,.078,2.27,.39,stop.destination,0xffffff);
    });
  });
  scene.add(v.root,b.mesh(mat.main));
}
