// The avenue ends are deliberately quite different. The Santos da Cunha
// tower has a low projecting podium. Near Liberdade the residential blocks
// sit perpendicular to the street, with long balcony façades on the returns.
import {S} from '../../render/surfaces.js';
import {horizontal,slidingDoors,roofServices} from '../../scenery/modernkit.js';
import {hipRoof} from '../../scenery/architecture.js';
import {tint} from '../../render/geometry.js';
import {words} from '../../render/lettering.js';
import {mount,sidesOf,sides,calc,ink,granite,slate,ground,civicNumber,rail,rollDoor,shrub} from './imaculadaKit.js';

const mid=0x9d9588,steel=0x484f55,glass=0x4b616b,limestone=0xe0d5bd;
function screen(b,x,y,W,H,detail,col=glass,frame=steel){
  const n=Math.max(1,Math.round(W/1.49));
  b.panel(x,y,.062,W,H,frame);
  for(let i=0;i<n;i++){
    const u=x+(i+.5-n*.5)*W/n;
    b.panel(u,y,.078,W/n-.062,H-.126,tint(col,i%2?.94:1.034),S.glass);
    if(detail>1&&i)b.box(u-W/(2*n),y,.085,.064,H,.096,frame);
  }
  if(detail>1)b.panel(x,y+H*.317,.092,W,.046,frame);
}

function apartment(b,x,y,W,H,detail,shaded,frame=calc){
  b.panel(x,y,.049,W+.138,H+.139,frame);
  b.panel(x,y,.064,W,H,glass,S.glass);
  if(shaded)b.panel(x,y+(1-shaded)*H*.5,.087,W+.013,H*shaded,0xe8e5da);
  if(detail>1){
    b.panel(x,y,.082,.043,H,frame);
    b.box(x,y-H*.5,.086,W+.232,.093,.194,tint(frame,.73));
    if(shaded)for(let j=1;j<5;j++)b.panel(x,y+H*(.5-shaded*j/5),.091,W,.012,0xb6b6b0);
  }
}

function balcony(b,x,y,W,Z,detail,solid=false){
  b.box(x,y-.108,Z*.471,W+.066,.226,Z+.127,0xd4cabb);
  if(solid){
    b.box(x,y+.448,Z,W,.882,.121,0x737572,S.stone,2.4);
    b.box(x,y+.91,Z,W,.058,.167,steel);
    for(const s of sides)b.box(x+s*W*.493,y+.446,Z*.5,.091,.885,Z,0x848582,S.stone);
  }else if(detail){
    rail(b,x,y,Z-.04,W-.124,.981,detail,0x6a6b63,1);
    if(detail>1)for(let s of sides)b.in(x+s*(W-.144)*.5,y,Z*.5,s*Math.PI*.5,()=>rail(b,0,0,0,Z,.987,1,steel,1));
  }else b.panel(x,y+.817,Z,W,.069,slate);
}

function shopBand(b,w,W,H,detail,style){
  const n=Math.max(1,Math.round(W/(style===2?3.948:4.571)));
  const unit=W/n;
  b.panel(0,(H-2)*.5,0,W+.012,H+2,style===2?0xd4c6a9:0xaca599,S.stone,W/3,H/3);
  b.box(0,H-.534,.126,W+.291,1.077,.427,style===2?0xd1c4a8:0x878378,S.stone,3.636);
  if(style!==2)b.box(0,H-.689,.276,W+.19,.227,.221,0xcac1ab);
  for(let i=0;i<n;i++){
    const u=(i+.5-n*.5)*unit;
    const floor=ground(b,w,u);
    screen(b,u,H-2.536,unit-.251,2.428,detail,style===2?0x48716f:0x495861);
    if(detail)screen(b,u,floor+1.609,unit-.301,2.692,detail,style===2?0x477779:0x4c5c60);
    if(detail){
      b.box(u-unit*.5,(H+floor-1.42)*.5,.165,.29,H-floor-.775,.442,0xc3bbaa,S.granite);
      b.box(u,H-3.899,.087,unit,.213,.221,0xb1a899);
    }
    if(style===1&&detail){
      const red=i!==n-1;
      b.box(u,floor+3.073,.228,unit-.227,.747,.236,red?0xa63738:0xd9d7d0);
      if(red)words(b,u,floor+3.078,.364,unit-.446,.372,'LarSonho',calc,1,.794);
      if(detail>1&&red){
        for(let j=0;j<12;j++){
          const x=u+(j%4-1.5)*unit/5;
          b.panel(x,floor+1.121+Math.floor(j/4)*.442,.107,unit*.158,.356,0xddd4bd);
          b.panel(x,floor+1.162+Math.floor(j/4)*.442,.111,unit*.136,.215,j%3?0x719099:0x9b624c);
        }
      }
    }
  }
}

function slab(b,w,h,W,H,detail){
  // The actual tall volume is T-shaped. Its two wings are inset from
  // the existing foundation footprint by between 3 and 10 metres.
  const Q=8.912,top=H-Q;
  const front=-2.393,L=28.407,D=10.835;
  const n=11,pitch=top/n;
  b.in(-1.492,Q,front,0,()=>{
    b.box(0,top*.5,-D*.5,L,top,D,limestone,S.stucco,5.483);
    b.box(0,top*.5,-D-5.403,21.737,top,10.881,0xd6cbb4,S.stucco,5.11);
    b.box(0,top-.116,-D*.5,L+.289,.278,D+.324,0xb5ab96);
    b.box(0,top-.12,-D-5.383,22.047,.286,11.06,0xb4a995);
    b.box(0,top+.474,-D-2.83,10.362,.993,7.636,0xc1bba8,S.stone);
    if(detail)roofServices(b,0,top+1.037,-D-2.678,0,3);
    b.panel(0,top*.5,.032,8.845,top-.031,0x646560);
    for(let i=0;i<n;i++){
      const y=i*pitch;
      for(let s of sides){
        for(let k=0;k<3;k++){
          const x=s*(6.108+k*3.247),v=9*i+k+(s>0?3:0);
          apartment(b,x,y+pitch*.507,1.51,1.166,Math.max(0,detail-1),[0,.34,.23,.61,.94,.18,.1][v%7],0xaeaa9d);
        }
        screen(b,s*2.091,y+pitch*.477,3.636,pitch*.728,detail>1?1:0,0x4b5c61);
        b.panel(s*2.267,y+pitch*.66,.101,3.881,pitch*.391,0x60615c,S.glass);
      }
      balcony(b,0,y,8.483,1.522,detail,true);
    }
    b.box(0,top*.5,1.539,.932,top+.418,.302,0x9a8f7e,S.stone);
    if(detail)for(let k=-2;k<=2;k++)b.box(k*.153,top*.497,1.714,.054,top+.405,.149,k===-2?0x965138:0xddd5bb);
    for(let s of sides)for(let j=0;j<2;j++){
      const Z=j?-D-5.473:-D*.5;
      b.in(s*(j?10.872:L*.5),0,Z,-s*Math.PI*.5,()=>{
        b.panel(0,top*.5,.026,1.915,top,0xb6b1a3,S.stone);
        for(let f=0;f<n;f++)for(let k=0;k<3;k++){
          apartment(b,3.073*(k-1),pitch*(f+.526),k===1?.731:1.438,1.294,0,(f+k)%4===0?.73:.135,0xbdb9ad);
        }
        if(detail)b.box(-4.174,top*.5,.079,.173,top,.154,0x7d7a70);
      });
    }
    b.in(0,0,-D-10.845,Math.PI,()=>{
      for(let f=0;f<n;f++)for(let k=0;k<7;k++)
        apartment(b,(k-3)*2.863,pitch*(f+.536),1.473,1.29,0,(f+k)%3===0?.55:.075,0xbdb4a2);
    });
  });
}

function tower(b,w,h,lod,low,compact){
  const detail=Math.max(0,3-lod-(low||compact?1:0)),H=h.height;
  horizontal(b,h.rings,h.ground+8.912,0xc2bbae,S.stone);
  sidesOf(b,h,(d,i)=>{
    if(i===2){
      b.panel(0,3.91,.013,d+.025,10.009,0x8c867c,S.stone,d/4,2.357);
      b.in(-9.821,0,0,0,()=>shopBand(b,w,17.558,8.911,detail,1));
      b.in(13.547,0,0,0,()=>shopBand(b,w,10.051,8.912,detail,0));
      b.box(3.683,5.671,.118,9.248,6.292,.331,0x60574e);
      b.in(3.683,0,.222,0,()=>{
        screen(b,0,6.283,8.741,2.749,detail);
        if(detail)slidingDoors(b,0,ground(b,w,0)+.023,.095,3.877,2.93,ink);
        b.box(0,4.118,.614,9.711,.445,1.597,0x897866);
      });
      slab(b,w,h,d,H,detail);
    }else if(i===6||i===8)shopBand(b,w,d,8.91,detail,i===6?1:0);
    else shopBand(b,w,d,8.911,Math.min(detail,1),0);
  });
}

function lowWing(b,w,h,lod,low,compact){
  const detail=Math.max(0,3-lod-(low||compact?1:0));
  horizontal(b,h.rings,h.ground+h.height,0xd5ccba,S.stone);
  sidesOf(b,h,(d,i)=>{
    shopBand(b,w,d,h.height,detail,2);
    if(i===0&&detail){
      slidingDoors(b,1.01,ground(b,w,1.01)+.047,.189,3.57,2.853,0x40595b);
      b.box(1.034,3.61,.812,6.175,.344,1.811,0xd4c5a5);
    }
  });
}

function plaza(b,w,h,lod){
  const Y=h.ground+.121;
  horizontal(b,h.rings,Y,0xc4bda9,S.slabs,3.2);
  sidesOf(b,h,(d,i)=>{
    if(i!==4)return;
    const y=ground(b,w,0);
    if(lod>1)return;
    for(let k=0;k<2;k++){
      const x=(k-.5)*8.393;
      b.box(x,y+.187,-1.013,5.021,.515,1.788,0xb9ac95,S.stone);
      for(let j=0;j<6;j++)shrub(b,x+(j-2.5)*.732,y+.49,-1.043,.569,.328,j%2?0x617c35:0x788d49,1);
      const u=x+(k?-.939:.961);
      b.cyl(u,y+1.957,-1.044,.056,.104,3.731,0x514f48,7);
      for(let s of sides){
        b.beam([u,y+3.618,-1.047],[u+s*.585,y+3.796,-1.044],.047,.049,ink);
        b.ell(u+s*.593,y+3.914,-1.044,.214,.224,.214,0xffe6a3,8,4);
      }
    }
  });
}

// The north-side blocks are four residential floors on a raised stone plinth.
// Their end walls are largely blind, with the balconies on the long returns.
function rose(b,w,h,lod,low,compact){
  const detail=Math.max(0,3-lod-(low||compact?1:0));
  const H=h.height,p=(H-1.11)/4;
  const wall=h.id===473728993?0xc2725b:h.id===473728996?0xcb7768:0xc9746e;
  sidesOf(b,h,(d,i)=>{
    const blank=i===2||i===6,floor=ground(b,w,0);
    b.panel(0,H*.5-.961,0,d+.018,H+1.922,blank?0xefeee5:wall,S.stucco,d/4,H/4);
    b.panel(0,.419,.015,d,.931-floor+2.139,0x897f73,S.granite,d/3.035,1);
    b.box(0,H-.091,.131,d+.327,.226,.583,0xe6e1d5);
    for(const s of sides)b.box(s*(d*.5-.256),H*.51,.014,.512,H*.989,.232,calc);
    if(i===6){
      hipRoof(b,0,H,-13.019,d+.711,26.572,1.825,h.id===473728997?0xc27255:0xc1664f);
      if(detail)b.box(0,H*.46,.073,.088,H*1.068,.128,0x6a6e6c);
    }
    if(blank){
      for(let f=0;f<4;f++){
        apartment(b,-d*.301,1.111+(f+.529)*p,.911,1.191,detail,f%2?.87:.42,0xcac6bb);
        if(detail>1)apartment(b,d*.321,1.111+(f+.524)*p,.827,.845,detail,.36,0xcac6bb);
      }
      if(detail)for(let k=-2;k<=2;k++)b.panel(k*1.832,.485,.058,1.107,.688,0x585956,S.glass);
      return;
    }
    const half=d*.5;
    b.panel(0,H*.537,.043,2.246,H-.921,0xb9685e);
    for(let k=0;k<8;k++)screen(b,0,1.584+k*1.517,2.163,1.264,1,0x495351,0x7d7a70);
    b.box(0,H*.535,.156,.321,H-.753,.229,calc);
    if(detail){
      slidingDoors(b,0,floor+.038,.283,2.246,2.223,steel);
      b.box(0,floor+2.451,.377,3.124,.244,1.302,granite);
    }
    for(let s of sides){
      const bx=s*half*.54;
      for(let f=0;f<4;f++){
        const Y=1.122+f*p;
        const shade=[0,.18,.98,.277,.469,.638][(f+(s>0?1:2))%6];
        for(let k of [-1,1])apartment(b,bx+k*half*.284,Y+p*.539,1.367,1.64,detail,shade);
        screen(b,bx,Y+1.353,3.666,2.497,Math.max(0,detail-1),0x526066,0xe8e5d8);
        if(detail)b.panel(bx,Y+2.387,.093,3.555,.391,0xd4d0c4);
        if(f)balcony(b,bx,Y,4.611,1.116,detail);
        if(f>0&&detail>1&&(f+s)%2===0){
          b.box(bx-.654,Y+.232,.973,1.009,.343,.332,0x965139);
          shrub(b,bx-.671,Y+.454,.932,.597,.376,0x507039,1);
        }
      }
      for(let q of sides)b.box(bx+q*2.236,H*.62,.358,.229,H*.772,1.114,calc);
      if(detail)rollDoor(b,bx,floor,.086,3.667,1.292,0x434a4b,1);
    }
  });
}

function rampGarden(b,w,h,lod){
  const Y=h.ground+.263;
  horizontal(b,h.rings,Y,0x84924d,S.grass);
  sidesOf(b,h,(d,i)=>{
    b.panel(0,-.444,0,d+.012,1.418,0x90897f,S.granite,d/2.191,.577);
    if(lod<2&&i===2)for(let k of [-1,1]){
      const x=k*d*.317;
      shrub(b,x,.472,-1.272,.982,.689,0x4f6c37,2);
    }
  });
}

function autoGlass(b,w,d,detail){
  const y=ground(b,w,0),H=4.087-y;
  b.panel(0,(4.087+y)*.5,.109,d-.068,H,0x3e565c,S.glass);
  const c=Math.max(1,Math.round(d/4.443));
  for(let i=0;i<c;i++){
    const u=d*((i+.5)/c-.5),W=d/c;
    b.box(u-W*.5,(4.087+y)*.5,.155,.145,H,.222,0x8c9393);
    if(detail>1&&i<c-1){
      // Low silhouettes behind the showroom mullions, one in each bay.
      const k=W*.357,car=i%3===0?0xafb6b5:i%3===1?0x475159:0x87989b;
      b.poly([[u-k,y+.39],[u-k*.92,y+.791],[u-k*.63,y+.987],[u-k*.397,y+1.342],
        [u+k*.32,y+1.342],[u+k*.69,y+.862],[u+k*.966,y+.771],[u+k,y+.323]],.121,.012,car);
      b.poly([[u-k*.476,y+.913],[u-k*.329,y+1.237],[u+k*.279,y+1.237],[u+k*.476,y+.913]],.143,.009,ink);
      for(let s of sides)b.ell(u+s*k*.59,y+.379,.144,.271,.267,.033,ink,8,4);
    }
  }
  b.box(0,4.053,.237,d+.18,.723,.573,0xe5e5de);
  b.box(0,y+.031,.093,d,.232,.259,granite);
  if(d>10&&detail){
    words(b,d*.203,4.086,.543,5.344,.451,'Bragamal',0x373c42,1,1.333);
    slidingDoors(b,d*.386,y+.009,.311,2.788,3.118,0xaaadab);
    civicNumber(b,d*.477,y+1.561,.266,'37');
  }
}

function southBlocks(b,w,h,lod,low,compact){
  const detail=Math.max(0,3-lod-(low||compact?1:0)),tall=h.id===162945717;
  const H=h.height,N=h.floors,base=tall?4.387:3.884,p=(H-base)/(N-1);
  horizontal(b,h.rings,h.ground+H,0x99715b,S.roof);
  sidesOf(b,h,(d,i)=>{
    const front=i===2,side=tall&&i===8,short=d<3.163;
    const c=tall?0xd88e7e:0xd9bfaf;
    b.panel(0,H*.5-.806,0,d+.023,H+1.612,c,S.stucco,d/4.194,H/4);
    b.box(0,H-.136,.027,d+.161,.279,.362,0xf5ebdd);
    if(d<1.026)return;
    const y=ground(b,w,0);
    if(tall&&(front||i===4||i===6))autoGlass(b,w,d,detail);
    else{
      b.panel(0,(base-1.58)*.5,.035,d,base+1.58,0x73574e,S.granite,d/2.51,1.54);
      if(front){
        screen(b,0,2.086,d-.529,3.238,detail,0x566367,granite);
        if(detail)slidingDoors(b,.376,y+.045,.18,2.343,2.442,0x96897e);
      }
      if(tall&&side){
        // Pastelaria São João remains exactly on the mapped return. Leave
        // clear space around the playable door and its separate shop sign.
        if(detail)for(const u of [-d*.403,-d*.259,-d*.114])
          screen(b,u,y+1.839,2.977,2.862,detail,0x435662,steel);
      }
    }
    if(short)return;
    const cols=Math.max(1,Math.round(d/(tall?3.23:3.526))),unit=d/cols;
    for(let j=0;j<N-1;j++){
      const Y=base+j*p;
      if(!tall||side)b.box(0,Y-.125,.078,d+.227,.226,.289,0xf0dfc8);
      for(let k=0;k<cols;k++){
        const u=(k+.5-cols*.5)*unit;
        const deck=(front||side)&&cols>2&&(k===0||k===1||k===cols-1&&!tall||side&&k===cols-2);
        if(deck){
          screen(b,u,Y+1.219,unit*.697,2.097,detail>1?1:0,0x555d64,calc);
          if(k===0)balcony(b,u+unit*.5,Y,unit*1.993,1.051,detail);
          else if(k>1)balcony(b,u,Y,unit*.941,.952,detail);
        }else{
          apartment(b,u,Y+p*.503,Math.min(unit*.633,1.714),1.324,detail,(k+j)%5===0?.73:.09);
        }
      }
    }
    if(detail&&d>5)for(let s of sides)b.box(s*(d*.5-.161),H*.588,.091,.156,H-.177-base,.164,0xe9dfce);
    if(front){
      hipRoof(b,0,H,-7.029,d+.337,14.384,2.27,tall?0xc96749:0xc77b59);
      if(tall){
        // The tall corner block has an L-shaped plan: a second hip roof
        // covers the rear/left wing separately, abutting the front roof
        // instead of overlapping it.
        hipRoof(b,-12.35,H,-22.35,21.3,15.5,2.08,0xc96749);
        if(detail)b.box(-4.6,H+.604,-9.6,6.661,1.418,4.62,0x9b8270);
      }
    }
  });
}

function cornerAnnex(b,w,h,lod){
  const H=h.height;
  horizontal(b,h.rings,h.ground+H,0xb9b7ac,S.stone,2.84);
  sidesOf(b,h,(d,i)=>{
    b.panel(0,1.641,0,d+.014,5.572,0xc3b7a3,S.stone);
    if(i===2||i===4)autoGlass(b,w,d,lod===0?2:1);
    b.box(0,H-.057,.126,d+.185,.173,.389,0x8a8882);
  });
}

function returnWall(b,w,h,lod,low,compact,house){
  // The main face onto Avenida da Liberdade is provided by liberdade.js.
  house(b,w,h,3,low,compact);
  sidesOf(b,h,(d,i)=>{
    if(i===0)return;
    const H=h.height;
    const front=i===2;
    b.panel(0,(H-2.116)*.5,.012,d+.018,H+2.116,front?0xe8e6de:0xd6ac7d,S.stucco,d/3,H/3);
    b.box(0,H-.118,.102,d+.062,.242,.354,0xeae6da);
    if(front){
      b.box(-.273,H*.489,.156,.181,H+.57,.186,0x646562);
      for(let j=0;j<4;j++)b.box(-.274,(j+.18)*H/4,.164,1.166,.218,.2,0x8e887f);
      b.panel(0,-.053,.034,d,1.931,granite,S.stone,d/3,.644);
    }else{
      const n=Math.max(2,Math.round(d/3.108));
      for(let j=0;j<4;j++)for(let k=0;k<n;k++){
        const x=d*(k+.5-n*.5)/n;
        apartment(b,x,(j+.572)*H/4,1.722,1.471,lod<1?1:0,(k+j)%3===0?.727:.088);
      }
    }
  });
}

export function blocks(w){
  mount(w,591849738,2,8.059,false,lowWing);
  mount(w,[-434.85,820.1],1,.784,false,plaza);
  mount(w,591849737,14,44.763,false,tower);
  for(const key of [473728993,473728996,473728997])mount(w,key,4,13.214,true,rose);
  mount(w,[377.35,451.65],1,.625,false,rampGarden);
  mount(w,162945737,4,13.419,true,southBlocks);
  mount(w,162945717,7,22.228,true,southBlocks);
  mount(w,1141072177,1,4.492,false,cornerAnnex);
  mount(w,149903994,0,0,null,returnWall);
}
