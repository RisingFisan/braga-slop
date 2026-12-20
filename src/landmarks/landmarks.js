import * as T from 'three';
import {registerServices} from './services.js';
import {registerFerreiros} from './ferreiros.js';
import {setupLodgings} from './lodgings/lodgings.js';
import {setupSolNascente} from '../streets/solnascente/solnascente.js';
import {setupCidadeDoPorto} from '../streets/cidadedoporto/cidadedoporto.js';
import {registerRoundabouts} from './roundabouts.js';
import {setupIrmaos} from '../streets/irmaos.js';
import {setupImaculada} from '../streets/imaculada/imaculada.js';
import {setupSantaCruz} from '../streets/santacruz/santacruz.js';
import {setupVinha} from './vinha.js';
import {setupRodovia} from './rodovia.js';
import {setupLiberdade} from '../streets/liberdade.js';
import {setupCeleiros} from '../streets/celeiros.js';
import {registerRaceway} from './motorsport.js';
import {registerParks} from './parks.js';
import {registerRiver} from './riverside.js';
import {registerLift} from './funicular.js';
import {registerMuseums} from './museums.js';
import {registerModern} from './modern.js';
import {registerHeritage} from './heritage.js';
import {registerStadiums} from './stadium.js';
import {registerChurches} from './churches.js';
import {registerEnterprise} from './enterprise.js';
import {registerCulture} from './culture.js';
import {registerBrasileira} from './brasileira.js';
import {registerSantaBarbara} from './santaBarbara.js';
import {registerCivic} from './civic.js';
import {registerSquares} from './squares.js';
import {registerSanctuaries} from './sanctuaries.js';
import {S} from '../render/surfaces.js';
import {Batch,tint} from '../render/geometry.js';
import {flag,balcony,sign} from '../scenery/houses.js';
import {classicLamp,orangeTree,parasol,bollard,bench,planter} from '../scenery/props.js';
import {TAU,DEG,clamp,dist2,rng,mix,choose,frame} from '../core/math.js';

import {stone,light,dark,deep,white,chalk,iron,gilt,slate,tiles,both,cross,orb,finial,statue,cap,circle,opening,windowArch,spandrel,archRim,herald,garland,hipRoof,pediment,pillar,stoneDoor,balusters,bell,dome,belfry} from '../scenery/architecture.js';

function portaNova(b,w){
  const x=-360.94,z=-26.82,y=w.height(x,z);
  b.in(x,y,z,1.526,()=>{
    const r=2.076,spring=4.64,top=7.76;
    for(let s of both){
      b.box(s*2.83,top*.5-.24,0,1.52,top+.48,2.24,stone,S.granite,2.69);
      b.box(s*2.82,.548,0,1.54,1.25,2.54,dark,S.ashlar);
      b.box(s*2.855,1.24,0,1.55,.18,2.54,light);
      for(let f of both){
        const d=1.135*f;
        for(let off of [-.32,.30]){
          b.box(s*2.884+off,4.282,d,.424,5.78,.41,stone,S.stone,1.92);
          b.box(s*2.884+off,1.587,d,.53,.27,.54,dark);
          b.box(s*2.884+off,1.764,d,.52,.094,.515,light);
          b.box(s*2.884+off,6.937,d,.514,.237,.558,dark);
          b.box(s*2.884+off,7.089,d,.586,.14,.622,light);
          b.box(s*2.884+off,7.219,d,.643,.15,.677,stone);
        }
        b.box(s*2.128,2.345,d,.159,4.64,.177,light,S.stone);
        b.box(s*2.174,4.608,d,.452,.173,.266,light);
        b.box(s*2.295,4.43,d,.3,.108,.122,dark);
      }
    }
    spandrel(b,0,spring,0,r,top,2.241,stone,24);
    for(let f of both){
      b.in(0,0,0,f>0?0:Math.PI,()=>{
        archRim(b,0,spring,1.177,r,.204,.172,light,21);
        b.arc(0,spring,1.231,r+.20,.071,.104,dark,27);
        b.arc(0,spring,1.259,r-.048,.069,.112,stone,30);
        b.poly([[-.129,6.52],[-.237,7.26],[.237,7.26],[.129,6.52]],1.261,.235,light);
        b.box(0,7.46,1.251,7.28,.157,.56,dark);
        b.box(0,7.604,1.272,7.52,.111,.617,light);
        b.box(0,7.721,1.265,7.44,.137,.606,stone);
        for(let s of both) {
          b.box(s*2.793,7.83,1.281,1.82,.182,.71,light);
          b.poly([[s*3.59,7.91],[s*1.53,7.91],[s*1.43,8.747]],1.171,.61,stone,S.stone);
          b.beam([s*3.59,7.934,1.219],[s*1.383,8.87,1.219],.128,.831,light);
          b.beam([s*3.38,7.921,1.49],[s*1.42,8.726,1.49],.093,.167,dark);
          b.arc(s*1.268,8.906,1.298,.422,.114,.216,stone,11,.497,Math.PI,TAU);
        }
        b.poly([[-1.27,7.749],[-1.17,8.14],[-.882,8.68],[-.93,9.37],[0,9.95],[.93,9.37],[.882,8.68],[1.17,8.14],[1.27,7.749]],1.038,.71,stone,S.granite);
        b.beam([-1.183,9.317,1.262],[0,9.992,1.262],.169,.651,light);
        b.beam([1.183,9.317,1.262],[0,9.992,1.262],.169,.651,light);
        herald(b,0,8.63,1.493,1.08);
      });
    }
    b.box(0,7.57,0,7.19,.41,2.56,stone,S.granite);
    b.box(0,8.469,0,1.715,1.943,2.36,stone,S.stone);
    for(let s of both)for(let f of both){
      b.box(s*2.89,8.228,f*.964,.714,.572,.71,stone,S.granite);
      cap(b,s*2.89,8.542,f*.964,.817,.755);
      b.cyl(s*2.89,9.747,f*.964,.134,.391,2.055,stone,4,S.stone,Math.PI/4);
      b.ell(s*2.89,10.869,f*.964,.135,.172,.135,light,7,4);
    }
    cap(b,0,9.84,0,1.125,1.265);
    b.box(0,10.458,0,.76,.807,.877,dark,S.granite);
    b.box(0,10.893,0,.928,.165,.986,stone);
    statue(b,0,10.99,0,.914,stone);
    b.cyl(.256,12.147,0,.02,.025,2.498,iron,6);
    b.ell(.256,13.43,0,.056,.139,.058,gilt,6,3);
  });
  const put=(fn,x,z,...a)=>fn(b,x,w.height(x,z),z,...a);
  put(classicLamp,-372.55,-29.53);put(classicLamp,-369.54,-19.58);
  put(classicLamp,-385.13,-14.26);put(classicLamp,-385.58,-30.88);
  put(orangeTree,-375.43,-29.72,12,1.09);
  put(orangeTree,-374.41,-18.54,20,1.17);
  put(orangeTree,-384.38,-29.62,36,1.14);
  put(orangeTree,-367.15,-29.27,27,.87);
  put(planter,-363.91,-22.77,42,.83);
  put(planter,-363.34,-29.53,33,.88);
  put(planter,-378.64,-30.24,17,.81);
  put(parasol,-378.14,-28.93,0xe3c598,1.63);
  put(parasol,-381.89,-29.22,0xffefd4,1.53);
  put(bench,-378.65,-16.24,2.745);
  // A freestanding wooden café menu beside the orange tree.
  b.in(-375.34,w.height(-375.34,-18.34),-18.34,1.94,()=>{
    b.box(0,.691,0,.756,.941,.044,0x935633);
    b.panel(0,.693,.028,.668,.838,0xfef5e5,S.chalk);
    b.box(0,1.193,0,.81,.079,.102,0xb67c44);
    for(let s of both){
      b.beam([s*.337,0,.052],[s*.337,1.187,.028],.061,.062,0xaa6436);
      b.beam([s*.337,0,-.496],[s*.337,1.187,-.065],.057,.058,0x734227);
    }
  });
  for(let i=0;i<6;i++)put(bollard,-388.794,-30+i*3.12);
  for(let i of [0,2])put(bollard,-364.6,-29.05+i*2.42);
  b.in(-367.31,w.height(-367.31,-30)+3.28,-29.791,.028,()=>b.panel(0,0,0,.85,.58,0xffffff,S.plate));
  for(let i=0;i<6;i++){
    const X=-355+i*9.17,Z=-27.7-i*1.32;
    garland(b,[X,y+6.6+i*.33,Z-3.85],[X+1.1,y+6.68+i*.296,Z+3.46],1.27,145+i);
  }
}


import {registerCentral} from './central.js';
import {registerMinho} from './minhocenter.js';
import {registerSchools} from './schools.js';
import {registerUniversity} from './university.js';
import {registerHospital} from './hospital.js';
import {registerShopping} from './shopping.js';

export function setupLandmarks(w){
  const sites=[];
  function site(x,z,r,fn,indoor=false){
    sites.push({x,z,r,fn,indoor});
  }
  function remove(...ids) {
    const set=new Set(ids);
    for(let h of w.allBuildings)if(set.has(h.id))h.special=true;
  }
  function dress(id,height,floors,color=white,tex=S.stucco,extra={}){
    let h=w.byId.get(id);
    if(!h)return;
    h.height=height;h.floors=floors;
    h.style={color,trim:stone,tex,shop:-1,balconies:false,shutter:false,...extra};
  }
  site(-362,-25,248,portaNova);
  site(-180,9,465,cathedral);
  remove(22746378);dress(953084301,9.3,2,stone,S.granite);
  registerSanctuaries(w,site,remove,dress);
  registerSquares(w,site,remove,dress);
  registerCivic(w,site,remove,dress);
  registerCulture(w,site,remove,dress);
  registerBrasileira(w,site,remove,dress);
  registerSantaBarbara(w,site);
  registerEnterprise(w,site,remove);
  registerChurches(w,site,remove,dress);
  registerStadiums(w,site,remove,dress);
  registerHeritage(w,site,remove,dress);
  registerModern(w,site,remove,dress);
  registerShopping(w,site,remove);
  registerCentral(w,site,remove);
  registerMinho(w,site,remove);
  registerHospital(w,site,remove);
  registerUniversity(w,site,remove);
  registerSchools(w,site,remove);
  registerMuseums(w,site,remove,dress);
  registerLift(w,site,remove,dress);
  registerRiver(w,site,remove,dress);
  registerParks(w,site,remove,dress);
  registerRaceway(w,site,remove,dress);
  // More sites
  w.byId.get(473728916).height=9.95;
  w.byId.get(473728916).floors=3;
  w.byId.get(1257535612).height=10.12;
  w.byId.get(1257535612).floors=3;
  setupLiberdade(w,sites);
  setupCeleiros(w,sites);
  registerFerreiros(w,site);
  registerServices(w,site);
  setupRodovia(w,sites);
  setupVinha(w,sites);
  setupSantaCruz(w,sites);
  setupImaculada(w,sites);
  setupIrmaos(w,sites);
  setupCidadeDoPorto(w,sites);
  registerRoundabouts(w,site);
  setupSolNascente(w,sites);
  setupLodgings(w,sites);
  w.rebuildTops();
  return sites;
}


function cathedral(b,w) {
  const x=-201.164,z=10.677,A=1.366,y=w.height(x,z);
  const c=0xb49f88;
  b.in(x,y,z,A,()=>{
    // Basilica with three naves, transept, chancel and characteristic openwork caps.
    b.box(0,5.08,-25.1,20.15,13,50.2,c,S.granite,2.84);
    b.box(0,10.36,-26.66,11.45,12.67,48.95,stone,S.granite,2.89);
    b.box(0,5.97,-41,32.8,15.77,11,c,S.granite,2.96);
    hipRoof(b,0,13.97,-41,33.76,11.48,3.8,0xda794b);
    hipRoof(b,0,16.75,-26.66,11.92,49.44,3.4,0xd97546);
    b.box(0,5.847,-53.99,15.7,16.724,17.42,c,S.granite,2.8);
    hipRoof(b,0,14.22,-54.4,16.483,17.26,3.24);
    for(let s of both){
      b.face([s*5.52,13.68,-7],[s*10.54,11.65,-7],[s*10.54,11.65,-35.55],[s*5.52,13.68,-35.55],0xdf784a,S.roof,[0,0,0,2.73,14,2.73,14,0]);
      b.in(s*10.12,0,-21.3,-s*Math.PI/2,()=>{
        for(let i=-2;i<=2;i++){
          windowArch(b,i*5.17,6.167,.013,1.3,3.85,light,.238);
          pillar(b,i*5.17+2.446,-.45,.14,.666,11.748,c);
        }
        stoneDoor(b,0,.065,.42,2.76,4.52,light,true);
        b.arc(0,3.2,.47,1.7,.3,.671,stone,18);
      });
    }
    b.box(0,12.78,-3.69,20.18,13.06,6.889,c,S.granite,3.3);
    b.box(0,18.48,-4.891,10.12,2.6,8.35,stone,S.granite);
    pediment(b,0,19.65,-.903,10.2,4.24,2.201,c);
    cap(b,0,19.213,-.19,20.74,.94,light);
    cross(b,0,23.98,-.634,2.026);
    windowArch(b,0,19.85,.245,1.185,2.36,dark,.172,false);
    statue(b,0,19.985,.481,1.06,light);
    for(let s of both){
      const u=s*7.128;
      b.box(u,10,-3.205,5.847,19.8,6.34,c,S.granite,2.82);
      belfry(b,u,19.92,-3.204,5.693,c,'se');
      for(let v of [-1,1]){
        pillar(b,u+2.52*v,8.89,.145,.466,10.426,stone);
      }
      b.panel(u,15.966,.047,1.871,2.371,dark,S.stone);
      b.panel(u,15.966,.063,1.364,1.932,0x514031,S.darkWindow);
      stoneDoor(b,u,10,.041,1.36,2.19,stone);
      pediment(b,u,12.668,.218,2.59,1.25,.693,stone);
    }
    windowArch(b,0,10.31,.064,1.686,4.32,stone,.34,false);
    statue(b,0,10.52,.25,1.963,light);
    for(let u of [-2.552,2.552])windowArch(b,u,10.268,.065,1.27,3.097,light,.245);
    for(let i=0;i<4;i++){
      let v=[-9.778,-3.867,3.867,9.778][i];
      b.box(v,3.97,1.38,1.112,8.48,3.186,c,S.granite,2.9);
      pillar(b,v,-.24,2.952,.543,8.676,stone,true);
      cap(b,v,8.497,2.73,1.524,1.22,light);
      finial(b,v,8.752,2.885,.748,c);
    }
    for(let i=0;i<3;i++){
      const u=(i-1)*6.807,r=i===1?3.311:2.398;
      b.panel(u,3.827,.045,r*2+.32,7.85,0x453731,S.granite,2.6,3.2);
      stoneDoor(b,u,.07,.217,r*1.045,5.18,0x877761,true);
      spandrel(b,u,4.314,1.66,r,8.47,2.873,c);
      for(let k=0;k<3;k++)archRim(b,u,4.314,3.093+k*.101,r+.152*k,.153,.186,tint(c,1+.091*k),17);
      for(let s of both){
        pillar(b,u+s*(r+.196),-.15,3.128,.221,4.533,light,true);
        for(let l=0;l<3;l++)b.cyl(u+s*(r+.092+l*.108),2.16,2.941-l*.193,.072,.075,4.33,stone,6);
      }
      b.box(u,8.24,3.012,2*r+.422,.382,.43,c);
      for(let k=0;k<11;k++)b.box(u+(k-5)*.177,1.85,2.158,.032,3.482,.032,iron);
      for(let v of [1.01,2.74,3.53])b.box(u,v,2.16,r*1.046,.048,.045,iron);
    }
    cap(b,0,8.518,1.37,20.576,3.633,light);
    balusters(b,0,8.845,2.983,20.47,.775,c,.389);
    for(let u of [-9.83,-4.02,4.02,9.83])orb(b,u,9.45,3.031,.54,stone);
    for(let k=0;k<3;k++)b.box(0,.071+k*.077,3.072-k*.355,20.95-k*.255,.149,2.58-k*.243,c,S.granite);
  });
  const put=(f,u,v,...a)=>f(b,u,w.height(u,v),v,...a);
  for(let i=0;i<4;i++){
    let u=-251+i*7.41,v=22.8-i*2.519;
    put(parasol,u,v-2.85,i%2?0x36554d:0xf4deba,1.799);
    if(i<3)put(orangeTree,u+3.42,v-4.1,i+15,.966);
  }
  for(let i=0;i<4;i++){
    let X=-244.2+i*7.28,Z=28.74-i*2.489;
    put(planter,X,Z,251+i,1.026);
  }
  put(classicLamp,-215.36,22.26);put(classicLamp,-219.6,6.316);
}


