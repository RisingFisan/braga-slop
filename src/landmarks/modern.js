import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {words} from '../render/lettering.js';
import {flag,balcony,sign} from '../scenery/houses.js';
import {classicLamp,parasol,bollard,bench,planter} from '../scenery/props.js';
import {TAU,DEG,clamp,dist2,rng,mix,choose,frame} from '../core/math.js';
import {stone,light,dark,deep,white,chalk,iron,gilt,slate,tiles,both,cross,orb,finial,statue,cap,circle,opening,windowArch,spandrel,archRim,herald,garland,hipRoof,pediment,pillar,stoneDoor,balusters,bell,dome,belfry} from '../scenery/architecture.js';
import {label,plaque} from '../scenery/architecture.js';
import {curtain,glass,metal,black,concrete} from '../scenery/modernkit.js';
import {registerForum} from './forum.js';

function station(b,w){
  const y=w.height(-756,124);
  b.in(-755.53,y,123.82,-2.786,()=>{
    b.box(0,10.44,-8.7,45.2,28.28,17.4,black,S.stone,4.14);
    curtain(b,0,-.8,.12,41,24.84,40,9,0x263344,0x34536d);
    for(let s of both){
      b.in(s*22.65,0,-8.7,-s*Math.PI/2,()=>curtain(b,0,1.31,0,14.2,22,10,8,0x252f35));
      b.box(s*21.57,12.068,.17,1.7,25.19,.53,0x434847);
      b.box(s*14.75,4.24,2.4,.32,9.23,.31,metal);
      b.box(s*8.46,4.69,1.17,1.34,11.21,2.3,chalk,S.marble,3.83);
    }
    b.box(0,24.31,-8.1,45.76,.49,18.19,0x464e53);
    b.box(0,22.94,.39,37.53,3.22,.53,0x20232b);
    b.box(0,6.642,1.71,43.89,.38,4.52,metal);
    b.box(0,8.594,2.06,18.92,4.437,3.21,concrete,S.stucco);
    b.box(0,11.06,2.01,19.41,.4,4.32,chalk);
    b.box(0,11.81,2.59,16.91,1.681,.37,black);
    label(b,0,11.82,2.79,16.16,1.279,1);
    curtain(b,0,-.7,.32,14.5,6.77,12,2,metal);
    for(let i of [-5.62,-1.92,1.92,5.62])b.box(i,3,1.97,.485,6.87,1.56,concrete);
    b.box(0,4.79,2.26,16.64,.195,2.331,metal);
    // The openwork steel globe sits clear in front of the roof and curtain
    // wall on a bracket mast from the headhouse roof, held by an equator ring.
    const C=0xbcb495, GY=24.15, GZ=6.05, GR=4.68;
    b.in(-.22,GY,GZ,0,()=>{
      const v=(j,a)=>[GR*Math.cos(j)*Math.cos(a),GR*Math.sin(j),GR*Math.cos(j)*Math.sin(a)];
      for(let i=0;i<20;i++)for(let k=-6;k<6;k++){
        const a=i*TAU/20,r=k*Math.PI/12;
        b.beam(v(r,a),v(r+Math.PI/12,a),.127,.106,C);
        if(k%2===0)b.beam(v(r,a),v(r,a+TAU/20),.16,.19,metal);
      }
      // Equatorial retaining ring and lower collar where the bracket meets it.
      for(let i=0;i<20;i++){
        const a=i*TAU/20,c=i*TAU/20+TAU/20;
        b.beam([GR*1.03*Math.cos(a),-.08,GR*1.03*Math.sin(a)],[GR*1.03*Math.cos(c),-.08,GR*1.03*Math.sin(c)],.15,.17,iron);
      }
      for(let i=0;i<12;i++){
        const a=i*TAU/12,c=a+TAU/12;
        b.beam([.78*Math.cos(a),-4.34,-.35+.78*Math.sin(a)],[.78*Math.cos(c),-4.34,-.35+.78*Math.sin(c)],.085,.095,iron);
      }
    });
    // Bracket mast from the headhouse crown to the globe's lower collar.
    {
      const topZ=GZ-.35, topY=GY-4.42, baseZ=2.9, baseY=11.27;
      b.beam([-.22,baseY,baseZ],[-.22,topY,topZ],.2,.22,iron);
      b.beam([-.22,baseY,baseZ],[-.22,topY-1.6,topZ+1.05],.09,.1,metal);
      b.beam([-.22,baseY,baseZ],[-.22,topY-2.3,topZ-.4],.09,.1,metal);
      b.box(-.22,baseY+.08,baseZ,.95,.28,.95,iron);
    }
    for(let s of both)flag(b,10.7*s,6.642,3.94,1.174);
  });
  plaque(b,-772.62,y,116.25,-2.786,19,3.54);
  for(let i=0;i<7;i++){
    const x=-771.9+i*5.42,z=115.66+i*2.013;
    bollard(b,x,w.height(x,z),z);
  }
  b.in(-802.4,w.height(-802,171),169.8,1.928,()=>{
    b.box(0,1.98,0,59.94,8.439,10.464,white,S.stucco);
    hipRoof(b,0,6.14,0,60.9,11.07,2.743,tiles);
    b.box(0,5.436,.89,25.724,11.46,13.43,white,S.stucco);
    hipRoof(b,0,11.156,.89,26.57,14.432,3.28);
    for(let s of both){
      b.in(0,0,0,s===1?0:Math.PI,()=>{
        for(let i=-6;i<=6;i++){
          let x=i*4.49,z=Math.abs(i)<3?(s===1?7.636:5.86):5.289;
          if(Math.abs(i)===3)x+=1.07*Math.sign(i);
          b.panel(x,1.153,z,4.491,2.975,white,S.blue,2.1,1.55);
          windowArch(b,x,.21,z+.078,1.88,4.57,light,.168);
          b.box(x,1.468,z+.138,.066,2.86,.06,chalk);
          b.box(x,4.953,z+.03,4.4,.172,.34,stone);
          if(Math.abs(i)<=2)b.panel(x,8.264,z+.11,2.4,3.28,0xfffcf4,S.window);
        }
        let d=s===1?7.726:5.93;
        cap(b,0,10.93,d,26.21,.57);
        b.box(0,5.881,d,6.083,1.161,.25,0x274470);
        label(b,0,5.881,d+.132,5.71,.834,0);
      });
    }
  });
  for(let [x,z] of [[-779.6,155.51],[-768.18,159.65],[-756.2,163.67]]){
    b.in(x,y,z,.356,()=>{
      for(let k=0;k<20;k++){
        let [u,,v]=b.xyz(0,0,k*11+3),dh=w.height(u,v)-y;
        for(let s of both){
          b.box(4.216*s,dh+.031,k*11+4,.133,.16,10.87,0xffd151);
          b.box(4.67*s,dh+2.32,k*11,.177,5.3,.198,0x778484);
        }
        if(k<15){
          b.box(0,5.7,k*11,12.11,.26,11.05,0xb7bbb8);
          b.box(0,5.114,k*11,11.336,.19,.16,metal);
          for(let s of both)b.beam([s*4.67,dh+4.42,k*11],[s*3.411,5.62,k*11],.119,.133,metal);
        }
      }
    });
  }
  for(let [x,z] of [[-758.3,162.9]]){
    b.in(x,0,z,.356,()=>{
      for(let n=0;n<5;n++){
        const len=n*20.8+13.2,[u,,v]=b.xyz(0,0,len);
        b.in(0,w.height(u,v),len,0,()=>{
          b.box(0,.63,0,2.37,1.12,19,black);
          b.box(0,2.22,0,2.85,2.926,20.33,0xd1dad5);
          b.box(0,3.782,0,2.54,.233,19.98,metal);
          for(let s of both)b.in(0,0,0,s*Math.PI/2,()=>{
            b.box(0,1.55,1.425,20.28,.446,.113,0xc6302f);
            b.panel(0,2.541,1.43,20.22,1.27,0x26303b);
            for(let j=-5;j<=5;j++){
              if(Math.abs(j)===4)b.box(j*1.76,1.926,1.42,1.74,2.697,.147,0xa31f2a);
              b.panel(j*1.76,2.55,1.502,1.519,1.027,0x355867,S.glass);
            }
          });
          if(n===0){
            b.box(0,2.283,-10.217,2.696,2.572,.714,0xc33330);
            b.box(0,2.813,-10.592,2.46,1.077,.071,0x1b2b40,S.glass);
            for(let s of both)b.box(s*.897,1.634,-10.6,.54,.22,.07,0xfff0a3,S.lamp);
          }
        });
      }
    });
  }
}


import {market} from './market.js';

function gnration(b,w) {
  const rand=rng(95);
  b.in(-118.06,w.height(-118,-363),-365.44,1.52,()=>{
    b.box(0,5.57,.097,62.96,12.76,.413,0xe7dccc,S.marble,3.8);
    b.box(0,12.032,0,63.26,.196,.796,black);
    for(let i=0;i<2;i++){
      for(let j=-8;j<=8;j++){
        const x=j*3.59;
        if(!i&&Math.abs(j)<2)continue;
        b.box(x,2.38+5.62*i,.33,1.972,3.763,.165,0xa49d91,S.granite);
        b.panel(x,2.38+5.62*i,.422,1.563,3.419,0xf5ebd7,S.window);
        b.box(x,4.267+5.62*i,.395,2.279,.2,.39,stone);
      }
    }
    // Suspended perforated metal shades, carried past the edge of the opening.
    // Panels hang from a rear rail; their rotated rear corners stay clear of
    // the stone surrounds and sill, and the swing is limited to +-0.30 rad.
    const C=[0xb8bbba,0xb6b8af,0xe0e2e1,0x93989a,0x5e676a];
    const halfW=.655,halfD=.0325,maxAng=.30,wallClear=.675;
    const rearMax=halfW*Math.sin(maxAng)+halfD*Math.cos(maxAng);
    const railZ=.635;
    for(let i=-6;i<=6;i++){
      let x=i*1.336,base=Math.abs(i)<4?4.7:1.55+rand()*2.38;
      b.box(x,7.355,railZ,.04,10.597,.036,metal);
      for(let v=base;v<12;v+=1.533){
        const c=choose(rand,C),d=rand()*.65;
        if(rand()<.23)continue;
        let ang=clamp(rand()*.619-.358,-maxAng,maxAng);
        let z=wallClear+rearMax+d;
        // If a shallower panel is mounted, reduce its swing so the rear edge
        // still clears the facade by the same margin.
        if(z-rearMax<wallClear){ang=0;z=wallClear+rearMax+d;}
        const span=Math.max(.02,z-railZ);
        b.box(x,v+.162,(railZ+z)*.5,.045,.045,span,metal);
        b.in(x,v,z,ang,()=>{
          b.box(0,.162,0,1.31,1.486,.065,c);
          for(let k=0;k<6;k++)b.panel(0,(k-2)*.22,.039,1.247,.043,tint(c,.73));
        });
      }
    }
    curtain(b,0,-.22,.43,10.23,4.72,7,2);
    b.box(0,4.288,1.585,12.52,.265,3.28,iron);
    b.box(0,3.804,3.19,10.205,1.29,.1,0x13232a);
    words(b,0,3.804,3.244,9.82,.76,'gnration',0xfff2dc,1,1.55);
    for(let i of both)planter(b,i*6.452,0,2.764,45,1.013);
  });
}
function caranda(b,w) {
  b.in(770.17,w.height(770,412),412.19,.6738,()=>{
    b.box(0,1.63,-38.39,25.05,6.319,76.66,concrete,S.stucco);
    b.box(0,4.77,-38.335,25.43,.345,76.914,chalk);
    b.box(3.21,5.029,-44.668,11.66,4.966,51.356,0xcac0ad,S.stone,4.128);
    curtain(b,0,-.29,.173,23.708,4.276,17,1,slate);
    b.box(0,4.002,1.124,25.616,.272,3.795,concrete);
    label(b,-1.21,3.343,1.06,12.2,.931,15);
    for(let s of both){
      b.in(s*12.566,0,-38.39,-s*Math.PI/2,()=>{
        b.panel(0,3.327,.028,74.77,1.41,glass,S.glass);
        for(let i=0;i<=30;i++)b.box(-37.45+i*2.5,2.184,.079,.26,4.774,.42,concrete);
      });
    }
  });
  for(let i=0;i<12;i++){
    let x=782+i*4.14,z=425-i*5.268;
    b.in(x,w.height(x,z),z,.676,()=>{
      b.box(0,2.166,0,.469,4.96,.513,0xab9d88,S.ashlar);
      b.box(0,4.422,0,.681,.446,1.23,0xa79d89);
      if(i<11&&i%3!==0)b.box(0,4.69,-3.36,.41,.42,6.74,concrete);
    });
  }
}
function plane(b,x,y,z,a,c) {
  b.in(x,y,z,a,()=>{
    b.ell(0,1.323,.72,.69,.634,3.257,0xf5f2e8,12,8);
    b.ell(0,1.695,.047,.616,.671,1.187,0x263e50,12,6);
    b.ell(0,1.416,-1.936,.589,.541,.731,0xe1e0d9,9,6);
    b.ell(0,1.384,-2.628,.177,.17,.262,c,8,4);
    b.beam([-.678,.537,-2.514],[.678,2.242,-2.514],.112,.066,iron);
    b.box(0,2.348,0,10.64,.15,1.478,0xfffcf2);
    b.box(0,1.473,3.72,3.86,.107,.923,white);
    for(let s of both){
      b.ell(.607*s,1.347,0,.099,.149,1.936,c,8,4);
      b.box(5.302*s,2.355,0,.404,.193,1.456,c);
      b.beam([s*.485,1.11,0],[s*3.46,2.311,.36],.07,.079,metal);
      b.beam([s*.593,1.179,-1.14],[s*.38,2.321,-.585],.077,.091,white);
      b.beam([s*.5,1.11,.516],[s*1.04,.285,.443],.077,.111,metal);
      b.ell(s*1.043,.255,.443,.126,.25,.268,iron,8,5);
      b.ell(s*1.043,.333,.407,.167,.179,.421,c,8,5);
    }
    b.beam([0,.233,-1.9],[0,1.047,-1.9],.102,.104,metal);
    b.ell(0,.239,-1.9,.112,.229,.234,iron,8,4);
    b.in(0,0,0,-Math.PI/2,()=>b.poly([[-2.92,1.313],[-3.69,2.903],[-4.303,2.963],[-4.206,1.263]],0,.156,c));
  });
}
function airfield(b,w) {
  b.in(-1543.49,w.height(-1543,-4067),-4066.83,2.65,()=>{
    b.box(0,2.623,-5.192,20.23,7.798,11.488,0xeadcbb,S.stone,4.3);
    curtain(b,0,1,.61,18.434,4.17,11,2,white);
    b.box(0,6.481,-4.254,21.211,.436,13.631,0xddd4c6);
    label(b,0,5.752,1.196,17.989,1.102,39);
    b.cyl(0,7.739,-4.61,4.133,3.686,2.27,white,8);
    b.cyl(0,10.082,-4.61,5.202,4.109,2.661,0x303f54,8,S.glass,Math.PI/8);
    b.cyl(0,11.58,-4.61,5.606,5.685,.55,white,8,0,Math.PI/8);
    b.cyl(0,13.618,-4.61,.062,.105,3.63,iron,6);
    b.ell(0,15.542,-4.61,.175,.172,.143,0xec3426,7,5);
    for(let i=0;i<8;i++){
      const a=i*TAU/8+Math.PI/8;
      b.beam([4.09*Math.cos(a),8.712,-4.61+4.09*Math.sin(a)],[5.267*Math.cos(a),11.341,-4.61+5.267*Math.sin(a)],.167,.167,white);
    }
  });
  const a=2.654;
  for(let [x,z,width] of [[-1494.5,-4093.25,28.27],[-1465.5,-4109.04,37.13]]){
    b.in(x,w.height(x,z),z,a,()=>{
      b.box(0,3.62,-7.88,width,10.232,15.65,metal,S.stone,6.1);
      b.box(0,3.826,0,width-1.6,7.795,.432,0x404c57);
      for(let j=0;j<20;j++)b.box((j-9.5)*(width-1.7)/20,3.793,.276,(width-2.49)/20,7.538,.216,0x929d9e);
      b.box(0,8.48,0,width+.225,.597,1.24,0x354e6e);
    });
  }
  for(let [x,z,a,c] of [[-1546,-4100,-.741,0xea5128],[-1525,-4113,.364,0x3872b3],[-1509,-4124,-1.027,0x227e68],[-1483,-4132,-.641,0xdda435]])plane(b,x,w.height(x,z),z,a,c);
  b.in(-1580,w.height(-1580,-4113),-4113,-.48,()=>{
    b.cyl(0,3.681,0,.069,.094,7.455,metal,6);
    for(let i=0;i<7;i++){
      let d=.492-i*.04;
      b.cyl(.17+i*.402,7.48-i*.058,0,d,d,.335,i%2?white:0xe35227,8);
    }
  });
}
export function registerModern(w,site,remove,dress){
  remove(570465035,267328255,1289182495,14291979,507427837,507427836);
  dress(16344195,11.79,2,0xe0d5c9,S.stucco,{modern:true});
  w.byId.get(16344195).roof=false;
  site(-774,169,490,station);
  site(-219,-471,342,market);
  site(-108,-366,282,gnration);
  registerForum(w,site);
  site(795,390,368,caranda);
  site(-1535,-4107,542,airfield);
}

