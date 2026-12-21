import {criticalOffice} from '../interiors/criticalOffice.js';
import {genesisOffice} from '../interiors/genesisOffice.js';
import {Batch} from '../render/geometry.js';
import {Scenery} from '../scenery/props.js';
import {grounds,surroundings} from '../scenery/tecmaia.js';
import {campusBuilding} from '../landmarks/tecmaia.js';
import {angle,blocks,origin} from '../world/sites/tecmaia.js';
import {pack} from './streamTiles.js';
import {Debris} from './debris.js';

// The park fits in a single view from above. Batch by building so the
// renderer can still cull the other façades when walking at street level.
export class Campus{
  constructor(scene,world,mat,low,software){
    this.world=world;this.low=low;this.software=software;
    this.queue=[];this.sites=[];
    this.scenery=new Scenery(scene,world,mat);
    this.debris=new Debris(scene);
    world.flightScenery=this.scenery;
    world.flightSites=[];
    const add=(draw,cast=true)=>{
      const b=new Batch();
      b.in(origin,0,0,angle,()=>draw(b));
      const mesh=pack(b.mesh(mat.main,cast,true));
      for(const p of b.props||[])world.addPropObject(p.kind,p.x,p.y,p.z,{a:p.a,scale:p.scale,baked:true});
      this.sites.push({mesh,lights:b.lights});
      scene.add(mesh);
      return mesh;
    };
    this.office=criticalOffice(scene,mat.indoor,this.sites);
    this.genesis=genesisOffice(scene,mat.indoor,this.sites);
    add(surroundings,false);
    add(b=>{this.scenery.grassAllowed=grounds(b)});
    for(const block of blocks){
      const {x,z}=world.byId.get(block.id);
      const mesh=add(b=>campusBuilding(b,block));
      world.flightSites.push({x,z,r:Math.hypot(block.width,block.depth)/2,mesh});
    }
  }
  quality(low,distance,vegetation){this.low=low;this.scenery.density=vegetation;this.scenery.last=null}
  breakProp(obj,context){
    this.scenery.destroy(obj.key);
    this.debris.spawn(obj,context?.impact);
  }
  update(x,z,force=false,agl,camera,dt=.016){
    this.office(x,z,dt);
    this.genesis(x,z);
    this.debris.update(dt);
    this.scenery.update(x,z,this.low,force,this.low&&this.software);
    if(this.lastBenches!==this.scenery.benches){
      this.lastBenches=this.scenery.benches;
      this.world.benches=this.world.fixedSeats.concat(this.lastBenches);
    }
  }
}
