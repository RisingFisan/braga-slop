import {S} from '../render/surfaces.js';
import {words} from '../render/lettering.js';
import {bollard,planter} from '../scenery/props.js';
import {industrialPoint as point,industrialAngle as angle,factoryRows} from '../scenery/factoryParking.js';

const steel=0x9ca9ad,iron=0x4c5c65,ivory=0xe6e5dc;
const floor=(w,u,v)=>w.height(...point(u,v));

// A surface laid in narrow strips follows the measured slope. The surrounding
// streets, kerbs, zebra crossings and junction are left to the paving pass.
function yard(b,w,x,z,X,Z,c=0x71777a,t=S.asphalt,level=.027){
  const n=Math.ceil((X-x)/3.76),m=Math.ceil((Z-z)/3.76);
  const p=(i,j)=>{
    const u=x+i*(X-x)/n,v=z+j*(Z-z)/m;
    return [u,floor(w,u,v)+level,v];
  };
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)
    b.face(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),c,t,[0,0,0,1,1,1,1,0]);
}
function stripe(b,w,u,v,U,V,width=.085,c=ivory){
  const d=Math.hypot(U-u,V-v),n=Math.max(1,Math.ceil(d/2.1));
  const pad=(i,s)=>{
    const x=u+(U-u)*i/n-(V-v)/d*width*.5*s,z=v+(V-v)*i/n+(U-u)/d*width*.5*s;
    return [x,floor(w,x,z)+.065,z];
  };
  for(let i=0;i<n;i++)b.face(pad(i,-1),pad(i,1),pad(i+1,1),pad(i+1,-1),c);
}
function spaces(b,w,start,end){
  for(const [x,z,n,along,d] of factoryRows.slice(start,end))for(let k=0;k<=n;k++){
    const u=x+(along?0:k-.5)*d,v=z+(along?k-.5:0)*d;
    if(along)stripe(b,w,u-2.369,v,u+2.369,v);
    else stripe(b,w,u,v-2.369,u,v+2.369);
  }
}
function hedge(b,w,u,v,n,along=true){
  for(let j=0;j<n;j++){
    const x=u+(along?0:j*1.092),z=v+(along?j*1.092:0);
    b.ell(x,floor(w,x,z)+.389,z,.831,.596,.795,j%3?0x576f35:0x688444,7,4,.16);
  }
}
function roofCarPark(b,w){
  yard(b,w,-16.932,-74.18,.21,71.359);
  yard(b,w,-19.759,-73.781,-16.932,66.229,0x899450,S.grass);
  yard(b,w,-28.294,-69.716,-25.45,51.83,0x949e5d,S.grass);
  yard(b,w,-25.211,-64.821,-19.759,61.615);
  yard(b,w,-19.759,66.229,-16.932,71.359);
  spaces(b,w,0,2);
  // Dual translucent photovoltaic canopies either side of the through aisle.
  for(const u of [-12.608,-3.624]){
    const lo=-71.683,step=5.813;
    for(let i=0;i<24;i++){
      const v=lo+i*step,V=v+step;
      const y=floor(w,u,v)+4.324,Y=floor(w,u,V)+4.324;
      const at=(x,f,h=0)=>[u+x,y+(Y-y)*f+.033*x+h,v+(V-v)*f];
      for(let j=0;j<4;j++){
        const x=(j-2)*1.747;
        const c=j%2?0x728a92:0x98afb2;
        b.face(at(x,0),at(x,1),at(x+1.732,1),at(x+1.732,0),c,S.glass,[0,0,0,3,1,3,1,0]);
        b.beam(at(x,0,.03),at(x,1,.03),.053,.052,0xe3e6dc);
      }
      for(let k=0;k<4;k++)b.beam(at(-3.515,k*.25,.022),at(3.515,k*.25,.022),.059,.063,ivory);
      b.beam(at(-3.636,0,-.116),at(3.636,0,-.116),.261,.184,steel);
      for(const s of [-1,1])b.beam(at(s*3.546,0,-.096),at(s*3.546,1,-.096),.196,.176,0xdce1df);
      const post=u+(u<-9?-2.927:2.727);
      const ground=floor(w,post,v);
      b.box(post,(ground+y)*.5,v,.218,y-ground,.249,steel);
      b.box(post,ground+.272,v,.321,.571,.378,0x777e81);
      b.beam([post,y-1.177,v],[u,y-.139,v],.143,.127,iron);
      b.box(u,y-.25,v,.11,.053,1.574,ivory,S.lamp);
    }
  }
  for(const [s,n] of [[-60,6],[-34,11],[2,13],[25,12],[42,8]])hedge(b,w,-18.095,s,n);
}

function aptivCourt(b,w){
  yard(b,w,-15.678,71.359,.223,85.012,0xc0bfba,S.slabs,.031);
  yard(b,w,0,76.21,75.199,93.41);
  yard(b,w,0,76.21,62.473,79.595,0xbaaea3,S.slabs,.057);
  yard(b,w,-17.869,94.161,-7.517,134.31,0xb7b9b5,S.slabs);
  yard(b,w,-14.927,90.243,0,94.158);
  yard(b,w,2.127,91.459,43.019,93.635,0xc6bcb5,S.slabs,.043);
  spaces(b,w,2,4);
  // Low stone garden wall and the three flagpoles seen at the junction.
  for(let j=0;j<9;j++){
    const u=-14.177+j*1.187,v=72.903,y=floor(w,u,v);
    b.box(u,y+.677,v,1.158,1.274,.41,0xa69b82,S.ashlar);
    b.box(u,y+1.317,v,1.179,.092,.439,0xbaa98c);
    if(j%2===0)hedge(b,w,u,71.699,1);
  }
  for(let j=0;j<3;j++){
    const u=-12.661+j*3.171,v=71.229,y=floor(w,u,v);
    b.cyl(u,y+5.741,v,.043,.079,11.475,steel,9);
    b.in(u,y+9.609,v,-.438,()=>{
      const p=(k,h)=>[k*.189,h-.16*k/7,.093*(k/7)*Math.sin(k*1.243+j)];
      for(let k=0;k<7;k++)b.face(p(k,-1.741),p(k+1,-1.741),p(k+1,1.739),p(k,1.739),ivory);
      for(let k=0;k<5;k++)words(b,.646,1.043-.542*k,.158,.296,.302,'APTIV'[k],0x23252a,1);
      for(let s of [-1,1])b.ell(.639,s*1.37,.121,.089,.092,.057,0xe44c2d,6,3);
    });
  }
  for(const u of [-3.033,1.649,4.753])bollard(b,u,floor(w,u,78.666),78.666);
  for(const v of [102.979,127.883])planter(b,-8.836,floor(w,-8.836,v),v,61,1.191);
  for(const v of [111.661,114.722]){
    const u=-9.198,y=floor(w,u,v);
    b.box(u,y+.981,v,.712,1.891,.513,0x78ae44);
    b.box(u-.363,y+1.261,v,.045,.58,.398,iron);
    b.box(u,y+1.943,v,.759,.104,.581,white);
  }
}
const white=0xeff0e7;

function centralYard(b,w){
  yard(b,w,75.199,76.229,257.661,96.453);
  yard(b,w,75.199,84.19,257.69,86.067,0xb6aea7,S.slabs,.039);
  yard(b,w,87.277,96.48,108.519,133.723);
  yard(b,w,176.63,-78.671,185.811,76.229,0x697176);
  yard(b,w,186.415,76.771,236.656,79.125,0xc1b7ab,S.slabs,.057);
  spaces(b,w,4,7);
  for(const [x,z] of [[131.437,81.311],[144.961,81.478],[163.941,81.694],[235.091,93.226]])hedge(b,w,x,z,4,false);
  for(let i=0;i<108;i++){
    const u=82+i*1.532,v=u<175?86.658:82.924;
    if([121,152.5,188.63,222.94].some(x=>Math.abs(x-u)<3.54))continue;
    stripe(b,w,u,v,u+.621,v,.234);
  }
  // The roof over the footpath runs beside the southern loading halls.
  for(let i=0;i<23;i++){
    const u=121.718+i*5.543,v=95.071,y=floor(w,u,v);
    b.box(u+2.76,y+4.622,v,5.576,.174,2.599,steel);
    b.box(u+2.76,y+4.716,v,5.536,.047,2.358,0x92a7af,S.glass);
    b.box(u,y+2.281,v+1.059,.173,4.593,.173,iron);
    b.beam([u,y+3.701,v+1.051],[u,y+4.512,v-.898],.129,.119,steel);
  }
}


function boschCourt(b,w){
  yard(b,w,345.65,67.512,374.266,95.863);
  yard(b,w,374.266,72.382,470.64,95.861);
  yard(b,w,345.792,-34.713,371.507,67.501);
  yard(b,w,356.797,95.88,372.843,177.834);
  yard(b,w,345.77,90.793,447.512,95.876,0xab8875,S.slabs,.063);
  yard(b,w,375.996,72.389,423.3,78.573,0xc0c1ba,S.slabs,.057);
  yard(b,w,364.435,67.885,374.414,83.639,0xc0c1ba,S.slabs,.057);
  for(let i=0;i<8;i++){
    const u=364.49+i*1.214;
    stripe(b,w,u,67.809,u,83.63,.458,0xf2eee3);
  }
  for(const [u,v,n] of [[375.367,95.1,4],[396.197,95.324,9],[427.611,77.66,11],[404.872,77.638,12]])hedge(b,w,u,v,n,false);
  // Projecting steel and glass walk between the assembly block and reception.
  const v=93.556;
  for(let k=0;k<11;k++){
    const u=345.589+k*5.439,y=floor(w,u,v)+4.611;
    const V=k<6?1.091:1.824;
    b.box(u+2.724,y,v,5.451,.119,V*2,0xaabdc1,S.glass);
    for(let s of [-1,1])b.box(u+2.724,y-.096,v+s*V,5.476,.244,.178,iron);
    for(let j=0;j<4;j++)b.box(u+j*1.357,y-.124,v,.08,.173,V*2+.06,steel);
    b.box(u+2.721,y-.219,v,1.016,.053,.134,ivory,S.lamp);
    if(k===3||k===4)continue;
    for(const s of [-1,1]){
      const z=v+s*(V-.117),g=floor(w,u,z);
      b.box(u,(g+y)*.5,z,.127,y-g,.181,iron);
      b.beam([u,y-.883,z],[u+1.311,y-.109,z],.081,.091,iron);
    }
  }
  b.in(361.942,floor(w,361.942,v)+4.446,v-1.228,Math.PI,()=>{
    b.box(0,0,0,8.489,.505,.127,ivory);
    words(b,0,0,.071,7.143,.223,'ATENÇÃO  TRÂNSITO CONDICIONADO',0x222c34,1);
  });
  // Reception directories are beside the marked approach, clear of the zebra.
  b.in(378.119,floor(w,378.119,90.916),90.916,Math.PI-.118,()=>{
    b.box(0,1.459,0,1.371,3.072,.232,0xd3d9d9);
    words(b,0,2.733,.129,1.142,.205,'BOSCH',0xca1e2b,1);
    for(let [i,text] of ['Receção','Visitantes','Produção','Expedição','Portaria'].entries()){
      const y=2.308-i*.318;
      b.panel(0,y,.126,1.312,.297,0x939fa1);
      b.panel(-.553,y,.143,.181,.292,0xeebc32);
      words(b,.093,y,.141,.854,.121,text,0x152832,1);
    }
  });
  for(const u of [367.116,368.336])planter(b,u,floor(w,u,91.699),91.699,17,.683);
  for(const u of [388.281,392.231])bollard(b,u,floor(w,u,90.881),90.881);
  for(let j=0;j<3;j++){
    const u=349.971+j*2.844,v=114.532,y=floor(w,u,v);
    b.cyl(u,y+5.342,v,1.261,1.291,9.824,0xccd4d7,15);
    b.ell(u,y+10.217,v,1.253,.574,1.288,ivory,14,5);
    for(let k=0;k<4;k++)b.cyl(u,y+1.161+k*2.859,v,1.301,1.306,.157,steel,15);
  }
}
function logistics(b,w){
  yard(b,w,258.042,-40.64,281.125,79.18);
  yard(b,w,257.661,79.18,274.366,231.749);
  yard(b,w,215.04,230.744,257.652,236.489);
  yard(b,w,274.376,229.32,324.331,235.632);
}
function southCarPark(b,w){
  yard(b,w,466.684,236.218,476.869,456.555);
  for(let k=0;k<12;k++){
    const u=475.977,v=266.739+k*15.405;
    if(v>447)continue;
    hedge(b,w,u,v,3);
  }
}

export function factoryGround(site){
  for(const [u,v,r,draw] of [
    [-8,1,286,roofCarPark],[4,89,219,aptivCourt],[163,83,271,centralYard],
    [381,85,257,boschCourt],[280,90,281,logistics],[465,338,267,southCarPark],
  ])site(...point(u,v),r,(b,w)=>b.in(-964.85,0,1654.05,angle,()=>draw(b,w)));
}

