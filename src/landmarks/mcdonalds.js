import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {both,circle} from '../scenery/architecture.js';
import {building,slidingDoors,roofServices,curtain,metal,localFloor,forecourt} from '../scenery/modernkit.js';
import {words} from '../render/lettering.js';
import {parasol,tree} from '../scenery/props.js';

const steel=0x343b3c,green=0x173e34,gold=0xffbf13,cream=0xfff9df,cedar=0xab6d3e;

// Two tapered arches share a short centre leg. Extrude the outline so the
// roof signs and the roadside pylon also read from oblique views.
function arches(b,x,y,z,h){
  for(const s of both){
    const points=[];
    for(let i=0;i<=16;i++){
      const a=i*Math.PI/16;
      points.push([.313+.366*Math.cos(a),Math.sin(a)]);
    }
    for(let i=16;i>=0;i--){
      const a=i*Math.PI/16;
      points.push([.295+.201*Math.cos(a),.889*Math.sin(a)]);
    }
    points[16]=[-.056,.174];
    points[17]=[.094,.174];
    b.poly(points.map(([u,v])=>[x+s*u*h,y+v*h]),z,.089*h,gold);
  }
}

function boxPlanter(b,w,x,z,d){
  const y=localFloor(b,w,x,z);
  b.box(x,y+.313,z,d,.694,.584,0x535b59);
  b.box(x,y+.657,z,d+.024,.06,.629,metal);
  b.box(x,y+.694,z,d-.085,.027,.529,0x483a2d);
  for(let i=0;i<d*4;i++){
    const X=x-d*.5+.114+i*.247;
    for(let j=0;j<5;j++){
      const a=j*2.39+i;
      b.tri([X-.115,y+.681,z-.072],[X+.147,y+.681,z+.048],
        [X+.328*Math.cos(a),y+1.052+.162*Math.sin(a),z+.29*Math.sin(a)],j%2?0x658442:0x859e53);
    }
  }
}

function menu(b,x,y,z){
  b.box(x,y,z,1.103,1.576,.121,steel);
  b.panel(x,y,z+.064,.957,1.433,0xf4e8cc);
  b.panel(x,y+.506,z+.073,.954,.404,green);
  words(b,x,y+.51,z+.086,.822,.127,'McMenu',cream,1);
  for(let j=0;j<2;j++){
    const Y=y+.066-j*.485;
    b.panel(x,Y-.165,z+.074,.81,.032,0xba8a5d);
    for(const [dy,width,col] of [[-.071,.407,0xc5782f],[-.016,.456,0x723619],[.027,.47,0x689635],[.084,.417,0xe39c45]]){
      b.panel(x-.143,Y+dy,z+.081,width,.061,col);
    }
    for(let k=0;k<3;k++)b.panel(x+.267,Y+.068*k-.072,z+.08,.186,.02,steel);
  }
}

function pavilion(b,w,door){
  const y=w.floor(door.tx,door.tz,null),white=0xfaf2df,ink=0x202728;
  // The west dining room is a half-round bay, simplified to five chords
  // in the footprint. Interpolate the curve between the two straight wings.
  const ring=w.byId.get(door.building).rings[0].slice(0,32);
  const dx=(ring[0]-ring[30])/2,dz=(ring[1]-ring[31])/2;
  for(let i=1;i<13;i++){
    const a=i*Math.PI/13,r=1-Math.cos(a),s=Math.sin(a)*.917;
    ring.push(ring[30]+r*dx+s*dz,ring[31]+r*dz-s*dx);
  }
  const badge=(u,Y,z,h)=>{
    b.box(u,Y,z,h*1.797,h*1.416,.149,ink);
    arches(b,u,Y-h*.513,z+.162,h);
  };
  building(b,w,{rings:[ring]},y,8.084,white,{roof:0xb4b5ac,trim:0,face:(d,i)=>{
    const lo=localFloor(b,w,0,.341),curve=i>=15,core=i>=1&&i<=5||i>=11&&i<=13;
    b.box(0,8.015,.227,d+.21,.174,.624,white);
    b.box(0,7.867,.155,d+.113,.099,.462,0xbfb9af);
    b.box(0,lo-.199,.075,d+.061,.724,.267,0x99968d,S.granite);
    if(core){
      if(i===3||i===12){
        const n=i===3?2:5;
        for(let j=0;j<n;j++){
          const x=(j-(n-1)*.5)*.803;
          circle(b,x,7.171,.045,.176,0xdad1c4);
          circle(b,x,7.168,.063,.133,0x555859);
        }
        if(i===3)menu(b,0,lo+1.54,.133);
      }else{
        const n=Math.ceil(d/.156);
        b.panel(0,3.882,.03,d,7.836,0x533627);
        for(let j=0;j<n;j++)b.box(d*((j+.5)/n-.5),3.892,.129,.092,7.98,.197,cedar);
      }
      return;
    }
    // Glazing above and below the cream spandrel. Dark cantilever with
    // recessed lights, cream round columns and occasional timber blinds.
    const n=Math.ceil(d/1.537),pitch=d/n;
    for(let j=0;j<n;j++){
      const u=pitch*(j+.5)-d/2,post=u-pitch*.5;
      b.panel(u,(lo+3.18)/2,.057,pitch,3.051-lo,ink);
      b.panel(u,(lo+3.228)/2,.081,pitch-.063,2.978-lo,0xe3dcd1,S.cafe,j%2?-1:1);
      b.panel(u,6.177,.057,pitch,2.499,ink);
      b.panel(u,6.187,.083,pitch-.053,2.387,(i+j)%3?0x627377:0x45535b,S.glass,.512,1,j*.358);
      if((i*3+j)%5===1)for(let k=0;k<16;k++)b.panel(u,5.126+.141*k,.113,pitch-.09,.06,0x9b7856);
      if((i+j)%3===0)for(const [base,H] of [[lo-.117,3.18],[4.914,7.46]]){
        b.cyl(post,(base+H)*.5,.098,.109,.109,H-base,white,8);
      }
      b.cyl(u,3.044,.661,.122,.091,.053,cream,8,S.lamp);
    }
    b.box(0,3.172,.444,d+(curve?.273:.537),.208,1.103,ink);
    b.box(0,4.939,.091,d+.098,.062,.197,metal);
    b.box(0,7.553,.094,d+.172,.236,.361,white);
    if(i===0||i===6||i===10||i===14){
      const s=i===0||i===10?1:-1,u=s*(d/2-.969);
      b.box(u,4.028,.105,1.963,7.756,.241,0x613e30);
      for(let j=-6;j<=6;j++)b.box(u+j*.149,4.03,.256,.089,7.75,.147,0x9c5e3a);
      if(i===0||i===14)badge(u,5.778,.402,.886);
      else menu(b,u,lo+1.546,.418);
      const cafe=i===10;
      const u0=i===14?-.399:0;
      b.box(u0,3.311,.895,d-.984,.085,.118,steel);
      words(b,u0,3.644,.979,d-1.08,cafe?.473:.565,cafe?'McCafé':'McDonald’s',0xfffdf6,cafe?2:1,-.65);
    }
    if(i===8||i===21){
      badge(0,4.234,.892,1.162);
      for(const s of both)b.beam([s*.827,3.272,.41],[s*.827,3.779,.86],.058,.061,ink);
    }
  }});
  b.in(door.tx,y,door.tz,door.a,()=>{
    slidingDoors(b,0,localFloor(b,w,0,.38),.142,3.982,2.715,steel);
    b.box(0,3.192,.852,5.786,.173,2.036,ink);
    badge(0,5.041,.124,1.478);
    for(const s of both){
      b.beam([s*2.386,4.074,.039],[s*2.386,3.271,1.774],.037,.041,steel);
      b.box(s*1.238,3.098,1.293,1.327,.049,.119,cream,S.lamp);
      boxPlanter(b,w,s*4.4,-.203,2.59);
    }
    for(const [u,v] of [[-7.33,.096],[-10.879,.46],[5.077,2.688]]){
      parasol(b,u,localFloor(b,w,u,v),v,0xe7d9bb,1.514);
    }
    // Low metal picnic tables beside the garden, clear of the main door.
    for(const [u,v] of [[-8.254,2.967],[-12.277,3.456],[7.344,3.942]]){
      const lo=localFloor(b,w,u,v);
      b.prop?.('picnicTable',u,lo,v);
      b.box(u,lo+.769,v,1.823,.063,.723,metal);
      for(const s of both){
        b.box(u,lo+.457,v+s*.674,1.823,.058,.278,metal);
        b.box(u+s*.64,lo+.355,v,.078,.833,.084,steel);
        b.box(u+s*.64,lo+.381,v,.074,.072,1.481,steel);
      }
    }
    // Low service screens keep the mechanical plant out of the street view.
    b.box(0,8.151,-5.722,14.438,.23,5.862,0x909897);
    for(let j=-3;j<=3;j++)b.box(2.42,8.319,-5.722+j*.72,7.982,.152,.625,0xbfc4bf,S.ribbed);
    for(const s of both)b.box(-4.263,8.713,-6.051+s*1.496,4.828,1.026,.117,0x969e99,S.ribbed);
    roofServices(b,-4.292,8.211,-6.051,0,1);
  });
}

function driveWindow(b,w,u,label){
  const y=localFloor(b,w,u,.446);
  b.box(u,y+1.593,.142,3.73,3.41,.379,steel);
  curtain(b,u,y+.881,.401,3.291,1.396,3,1,metal,0x465964);
  b.box(u,y+.872,.452,3.49,.138,.723,metal);
  b.box(u,y+3.332,.962,4.348,.243,2.087,steel);
  b.box(u,y+3.301,2.02,4.349,.074,.039,gold);
  words(b,u,y+2.764,.361,3.381,.317,label,cream,1);
}

function gualtar(b,w,door){
  const y=w.floor(door.tx,door.tz,null);
  building(b,w,door.building,y,4.732,0x665f53,{trim:steel,roof:0x878887,tex:S.stone,face:(d,i)=>{
    const lo=localFloor(b,w,0,.402);
    b.box(0,lo-.14,.027,d+.02,.854,.135,steel);
    b.box(0,3.975,.104,d+.143,1.452,.271,0x303636);
    b.box(0,4.706,.172,d+.237,.143,.392,0x5d635f);
    if(i===3){
      curtain(b,0,lo+.045,.118,d-.16,3.272-lo,9,1,steel,0x405765);
      for(const s of both)for(let k=0;k<14;k++)b.box(s*5.889,lo+.562+k*.158,.218,1.327,.049,.114,cedar);
    }else if(i===1){
      driveWindow(b,w,-2.723,'1   Pagar');
      b.panel(2.011,1.187,.06,2.92,3.36,0x424746,S.ribbed,1,2);
      arches(b,2.031,2.97,.381,1.434);
    }else{
      const s=i===2?-1:1;
      curtain(b,s*5.842,lo+.163,.122,12.137,3.151-lo,8,1,steel,0x425967);
      b.box(s*5.842,3.198,.643,12.591,.164,1.32,steel);
      for(let j=0;j<22;j++)b.box(s*5.842,3.115,.141+j*.054,12.317,.066,.041,cedar);
      for(let j=0;j<24;j++)b.box(-s*(.312+j*.177),1.519,.132,.137,4.704,.247,tint(cedar,.93+j%4*.052));
      b.box(-s*2.364,4.476,.169,4.399,2.434,.393,green);
      arches(b,-s*2.364,3.552,.489,1.892);
      words(b,s*6.353,3.982,.297,8.52,.826,'McDonald’s',cream,1,-1.061);
      if(i===0)driveWindow(b,w,-7.583,'2   Recolher');
      else{
        b.box(8.082,1.081,.11,4.864,4.048,.258,0x4e514c,S.ribbed,3);
        words(b,8.06,2.011,.252,4.018,.613,'McDrive',cream,1);
        b.panel(8.073,1.492,.257,3.931,.059,gold);
      }
    }
  }});
  b.in(door.tx,y,door.tz,door.a,()=>{
    slidingDoors(b,0,localFloor(b,w,0,.48),.17,4.46,2.857,steel);
    // Horizontal timber pergola, with a clear path through the terrace.
    forecourt(b,w,-5.863,8.758,-.12,10.132,0xc9c4b8);
    // The ordering and collection hatches face the same continuous apron.
    forecourt(b,w,7.367,8.812,-24.39,-.12,0xb8b3a5);
    forecourt(b,w,-6.183,-5.847,-24.39,-.12,0xb8b3a5);
    forecourt(b,w,-5.805,7.347,-25.825,-24.287,0xb8b3a5);
    for(const [x,z,a] of [[10.934,-14.5,0],[-8.37,-12,Math.PI]]){
      b.in(x,0,z,a,()=>{
        const pt=(u,v)=>[u,localFloor(b,w,u,v)+.021,v];
        b.tri(pt(0,-1.318),pt(-.584,-.241),pt(.584,-.241),cream);
        b.face(pt(-.162,-.241),pt(-.162,1.32),pt(.162,1.32),pt(.162,-.241),cream);
      });
    }
    for(let j=0;j<=4;j++)b.box(-5.74+j*3.272,3.281,1.754,.155,.261,3.574,steel);
    for(let i=0;i<19;i++)b.box(.798,3.105,i*.177+.206,13.191,.148,.11,cedar);
    // Keep the sign legible from the door as well as across the drive.
    b.box(.812,3.444,3.594,13.318,.737,.181,steel);
    words(b,.498,3.438,3.703,4.386,.481,'McDonald’s',cream,1,-.737);
    arches(b,-2.228,3.171,3.732,.534);
    for(let i=-2;i<=2;i++)b.cyl(i*2.166,3.02,1.868,.113,.108,.045,cream,8,S.lamp);
    for(const u of [-5.721,7.325]){
      const lo=localFloor(b,w,u,3.49);
      b.box(u,(lo+3.24)/2,3.49,.183,3.47-lo,.188,steel);
      for(let j=0;j<13;j++)b.box(u,lo+.348+j*.175,1.928,.128,.081,2.828,cedar);
    }
    for(const s of both){
      boxPlanter(b,w,s*3.856,.948,2.659);
      for(const v of [3.577,7.622])parasol(b,s*3.77,localFloor(b,w,s*3.77,v),v,0xeeebdf,1.788);
    }
    boxPlanter(b,w,4.394,9.879,4.702);
    menu(b,5.913,1.515,.297);
    roofServices(b,2.013,4.753,-15.65,Math.PI/2,3);
    for(const [x,z] of [[-14.633,-8],[-14,-19.941],[-10.618,-32.6],[5.543,-35.13],[13.318,-31.51]]){
      b.in(x,localFloor(b,w,x,z),z,0,()=>tree(b,83+Math.round(x+z),true));
    }
    // Order point on the inner edge of the lane, opposite the terrace.
    b.in(7.972,localFloor(b,w,7.972,-7.16),-7.16,-.54,()=>{
      b.box(0,1.176,0,1.36,2.51,.323,steel);
      menu(b,0,1.376,.181);
      b.box(0,2.521,.142,1.617,.121,.742,gold);
      b.box(.954,1.003,0,.341,2.158,.277,steel);
      b.panel(.954,1.479,.145,.246,.285,metal,S.ribbed);
    });
    for(let i=0;i<14;i++){
      const v=-23.621+i*1.735,u=14.912;
      const start=b.tex.length;
      b.box(u,localFloor(b,w,u,v)+.329,v,.955,.841,1.793,tint(0x456334,1+i%3*.039),S.grass);
      b.cutaway(start);
    }
    // The marker stands beside the loop, perpendicular to through traffic.
    const u=14.01,v=-18.643;
    b.in(u,localFloor(b,w,u,v),v,0,()=>{
      b.cyl(0,5.046,0,.154,.223,10.274,steel,9);
      b.box(0,9.26,0,3.943,3.578,.477,green);
      b.box(0,6.863,0,3.936,.984,.409,steel);
      for(const a of [0,Math.PI])b.in(0,0,0,a,()=>{
        arches(b,0,8.153,.371,2.315);
        words(b,0,6.871,.226,3.451,.519,'McDrive',cream,1);
      });
    });
  });
}

export function registerRestaurants(w,site){
  for(const [id,height,floors,draw] of [[108153355,8.1,2,pavilion],[162695731,4.74,1,gualtar]]){
    const h=w.byId.get(id),door=w.businesses.find(s=>s.building===id&&s.standalone);
    if(!h||!door)continue;
    Object.assign(h,{special:true,height,floors,roof:false,modelledDoor:door});
    site(h.x,h.z,268,(b,world)=>draw(b,world,door));
  }
}
