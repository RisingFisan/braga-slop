import {S} from '../../render/surfaces.js';
import {arrival} from './lodgingCourt.js';
import {approach,ordinary,plaque,pearl,granite,silver} from './lodgingDetails.js';
import {melia,stationHotel,brandedHotel,brands,motel} from './lodgingModern.js';
import {bracara,vilaGale,innside,moonSun,gardenVilla} from './lodgingHeritage.js';
import {mountain,mountainHotels} from './lodgingHills.js';

// Keep the visit directory immutable. One site per entrance, including
// small plaques on the two hotels already built by the avenue models.
// Larger sites also supply the long-distance silhouette while flying.
export function setupLodgings(w,sites){
  for(const s of w.services||[]){
    if(s.kind!=='hotel')continue;
    const h=w.allBuildings[s.bIndex]||w.byId.get(s.building);
    if(!h)continue;
    const f=approach(w,s,h);
    const add=(r,build)=>sites.push({x:s.tx,z:s.tz,r,lodging:s.id,fn:(b,w)=>{
      arrival(b,w,f);
      build(b,w);
    }});
    const front=(fn,r=167)=>add(r,b=>b.in(s.tx,f.y,s.tz,s.a,()=>fn(b,f)));
    const shape=(height,rows,color,roof=true)=>{
      h.style={...h.style,color,trim:granite,tex:S.stucco,shop:-1,balconies:false,
        shutter:false,gallery:undefined,generic:false,modern:!roof};
      if(height!=null){
        f.H=height;h.height=height+f.y-h.ground;
        h.roof=roof;h.floors=rows;
      }
    };
    if(s.id==='w107971561'){
      front(b=>{
        plaque(b,2.346,1.654,.578,s,0xa42951,silver);
        b.box(2.346,1.654,.29,.14,.14,.54,silver);
      },124);
      continue;
    }
    if(s.dedicated||s.id==='w1353955404'){
      front(b=>{
        plaque(b,3.456,1.597,.353,s,0x427053,pearl);
        b.box(3.456,1.597,.166,.14,.14,.3,pearl);
      },124);
      continue;
    }
    if(s.id!=='w167142469'&&s.part==null)(h.fronts??=new Set()).add(s.edge);
    const p=mountainHotels[s.id],brand=brands[s.id];
    if(p){
      h.special=true;
      shape(p.H,Math.round(p.H/p.pitch),p.wall);
      add(319,(b,w)=>mountain(b,w,f,p));
    }else if(brand){
      const floors=brand.rows||Math.max(3,h.floors);
      shape(Math.max(f.H,3.719+(floors-1)*3.016),floors,brand.body,false);
      front(b=>brandedHotel(b,f,brand),226);
    }else switch(s.id){
      case 'w1445749732':{
        const tower=w.byId.get(833279186);
        if(tower){
          tower.special=true;tower.roof=false;
          tower.style={...tower.style,color:0x5c8292};
        }
        h.special=true;
        shape(8.461,2,0x50687a,false);
        add(536,(b,w)=>melia(b,w,f,tower));
        break;
      }
      case 'w1423619688':
        h.special=true;
        shape(8.655,2,0xfffcf4);
        add(302,(b,w)=>innside(b,w,f));
        break;
      case 'n7010497154':
        front(vilaGale,242);break;
      case 'n2195511272':
        shape(12.599,4,0xddd2bb);front(bracara,216);break;
      case 'n2857797543':
        shape(15.926,5,0xf5ebd4);front(moonSun,198);break;
      case 'w104689084':
        shape(18.791,6,0xcac6b9,false);front(stationHotel,254);break;
      case 'w109126901':
        shape(8.579,2,0xf5ebd4);front(gardenVilla,234);break;
      case 'w146539428':
        shape(3.681,1,0xddd4bd,false);front(motel,213);break;
      default:
        front(ordinary);
    }
  }
}
