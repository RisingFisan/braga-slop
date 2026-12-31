import {masonry} from './masonry.mjs'
// Adapt the Sé from src/landmarks/landmarks.js. Neighbouring scenery
// stays with the city's streamed furniture.
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {statue} from './sculpture.mjs'
import {stone,light,dark,iron,both,cross,orb,finial,cap,windowArch,archRim,
  hipRoof,pediment,pillar,stoneDoor,balusters,belfry} from '../src/scenery/architecture.js'

export function cathedral({x,z,angle},y){
  const b=new Batch(),blocks=[],c=0xb49f88
  function footprint(corners){
    const ring=[]
    for(const [u,v] of corners){
      const [px,,pz]=b.xyz(u,0,v)
      ring.push(px,pz)
    }
    blocks.push({rings:[ring]})
  }
  function block(u,v,width,depth){
    footprint([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,d])=>[u+a*width/2,v+d*depth/2]))
  }
  function solid(u,h,v,width,height,depth,...finish){
    block(u,v,width,depth)
    b.box(u,h,v,width,height,depth,...finish)
  }
  // The snapshot ground rises towards the east. Bury each course down to
  // the foundation and keep its projecting top above the highest corner.
  function plinth(v,width,depth,top){
    b.box(0,(top-.5)/2,v,width+.08,top+.5,depth+.08,dark,S.granite)
    b.box(0,top,v,width+.14,.12,depth+.14,stone,S.stone)
  }
  b.in(x,y,z,angle,()=>{
    // Basilica with three naves, transept, chancel and characteristic openwork caps.
    const pilasters=Array.from({length:5},(_,i)=>(i-2)*5.17+2.446)
    const nave=[]
    for(const s of both){
      const side=[[s*10.075,-50.2]]
      const projections=pilasters.map(u=>({v:-21.3-s*u,half:.44,reach:10.58}))
      projections.push({v:-21.3,half:2,reach:10.71})
      for(const {v,half,reach} of projections.sort((a,b)=>a.v-b.v)){
        side.push([s*10.075,v-half],[s*reach,v-half],[s*reach,v+half],[s*10.075,v+half])
      }
      side.push([s*10.075,0])
      nave.push(...(s<0?side:side.reverse()))
    }
    footprint(nave)
    b.box(0,5.08,-25.1,20.15,13,50.2,c,S.granite,2.84);
    b.box(0,10.36,-26.66,11.45,12.67,48.95,stone,S.granite,2.89);
    solid(0,5.97,-41,32.8,15.77,11,c,S.granite,2.96);
    plinth(-41,32.8,11,1.42)
    hipRoof(b,0,13.97,-41,33.76,11.48,3.8,0xda794b);
    hipRoof(b,0,16.75,-26.66,11.92,49.44,3.4,0xd97546);
    solid(0,5.847,-53.99,15.7,16.724,17.42,c,S.granite,2.8);
    plinth(-53.99,15.7,17.42,2.18)
    hipRoof(b,0,14.22,-54.4,16.483,17.26,3.24);
    for(let s of both){
      const roof=[[s*5.52,13.68,-7],[s*10.54,11.65,-7],[s*10.54,11.65,-35.55],[s*5.52,13.68,-35.55]]
      if(s<0) roof.reverse()
      b.face(...roof,0xdf784a,S.roof,[0,0,0,2.73,14,2.73,14,0])
      b.in(s*10.12,0,-21.3,-s*Math.PI/2,()=>{
        for(let i=-2;i<=2;i++){
          windowArch(b,i*5.17,6.167,.013,1.3,3.85,light,.238);
          pillar(b,pilasters[i+2],-.45,.14,.666,11.748,c);
        }
        b.box(0,1.55,.16,3.98,3.3,.5,c,S.granite)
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
    b.box(0,19.897,.373,.846,.178,.72,stone,S.stone)
    statue(b,0,19.985,.481,1.06,light,{detail:'relief',pose:'prayer'});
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
    b.box(0,10.394,.25,1.391,.26,.981,stone,S.stone)
    statue(b,0,10.52,.394,1.963,light,{detail:'parapet',pose:'gathered',turn:.151});
    for(let u of [-2.552,2.552])windowArch(b,u,10.268,.065,1.27,3.097,light,.245);
    for(let i=0;i<4;i++){
      let v=[-9.778,-3.867,3.867,9.778][i];
      b.box(v,3.97,1.38,1.112,8.48,3.186,c,S.granite,2.9);
      block(v,1.54,1.112,3.52); // Include the projecting columns.
      pillar(b,v,-.24,2.952,.543,8.676,stone,true);
      cap(b,v,8.497,2.73,1.524,1.22,light);
      finial(b,v,8.752,2.885,.748,c);
    }
    for(let i=0;i<3;i++){
      const u=(i-1)*6.807,r=i===1?3.311:2.398;
      b.panel(u,3.827,.045,r*2+.32,7.85,0x453731,S.granite,2.6,3.2);
      stoneDoor(b,u,.07,.217,r*1.045,5.18,0x877761,true);
      // Closed front and back faces for the remake's single-sided material.
      const profile=[[u-r,8.47],[u+r,8.47]]
      for(let j=0;j<=20;j++){
        const a=j*Math.PI/20
        profile.push([u+r*Math.cos(a),4.314+r*Math.sin(a)])
      }
      b.poly(profile.reverse(),1.66,2.873,c,S.granite)
      // Fill the clear span between piers. The rails and collision share
      // their endpoints so there is no walkable gap beside a closed gate.
      const span=2*r+.04,bars=Math.ceil(span/.177)
      block(u,2.16,span,.048)
      for(let k=0;k<3;k++)archRim(b,u,4.314,3.093+k*.101,r+.152*k,.153,.186,tint(c,1+.091*k),17);
      for(let s of both){
        pillar(b,u+s*(r+.196),-.15,3.128,.221,4.533,light,true);
        for(let l=0;l<3;l++)b.cyl(u+s*(r+.092+l*.108),2.16,2.941-l*.193,.072,.075,4.33,stone,6);
      }
      b.box(u,8.24,3.012,2*r+.422,.382,.43,c);
      for(let k=0;k<bars;k++)b.box(u+((k+.5)/bars-.5)*span,1.85,2.158,.032,3.482,.032,iron);
      for(let v of [1.01,2.74,3.53])b.box(u,v,2.16,span,.048,.048,iron);
    }
    cap(b,0,8.518,1.37,20.576,3.633,light);
    balusters(b,0,8.845,2.983,20.47,.775,c,.389);
    for(let u of [-9.83,-4.02,4.02,9.83])orb(b,u,9.45,3.031,.54,stone);
    // Keep the walkable apron within one low step of the level forecourt.
    for(let k=0;k<3;k++)b.box(0,.027*k,3.072-k*.355,20.95-k*.255,.148,2.58-k*.243,c,S.granite);
  });
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.64),indices:b.index,blocks}
}
